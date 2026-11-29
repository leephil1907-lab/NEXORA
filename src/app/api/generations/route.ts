import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { clientIp, rateLimit, tooManyResponse } from "@/lib/server/rate-limit";
import { screenPrompt, screenReferenceEditPrompt, screenErrorMessage } from "@/lib/server/prompt-screen";
import { writeAudit } from "@/lib/server/audit";
import { createAdminClient } from "@/lib/supabase/admin";
import { generationRequestSchema } from "@/lib/generations/schema";
import { getModel, isLegacyModel, startProviderJob, providerReady, ProviderNotConfiguredError } from "@/lib/providers";
import { creditCost, costBreakdown } from "@/lib/generations/pricing";
import { sanitizeLoraRefs } from "@/lib/lora";

export const runtime = "nodejs";
export const maxDuration = 300;

const JOB_COLUMNS =
  "id, kind, prompt, aspect_ratio, status, provider_status, error_message, created_at, updated_at, asset_path, asset_mime_type, asset_bytes, model_id, settings, favorite, rating, extended_from, credits_reserved";

function sensitiveEnabled(): boolean {
  const raw = (process.env.NEXORA_ALLOW_SENSITIVE ?? "false").toLowerCase();
  return raw === "true" || raw === "1" || raw === "yes";
}

export async function GET(request: Request) {
  let supabase;
  try { supabase = await createClient(); } catch {
    return NextResponse.json({ error: "Authentication service is unavailable." }, { status: 503 });
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to view your generations." }, { status: 401 });
  const ageAdmin = createAdminClient();
  const { data: ageProfile, error: ageProfileError } = await ageAdmin.from("profiles")
    .select("age_verified_at").eq("id", user.id).single();
  if (ageProfileError || !ageProfile?.age_verified_at) {
    return NextResponse.json({ code: "AGE_VERIFICATION_REQUIRED", error: "Complete NEXORA's 18+ age verification before using this feature." }, { status: 403 });
  }


  const url = new URL(request.url);
  const limit = Math.min(30, Math.max(1, Number.parseInt(url.searchParams.get("limit") || "12", 10) || 12));
  const filter = url.searchParams.get("filter") || "all";

  let query = supabase.from("generations")
    .select(JOB_COLUMNS)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (filter === "images") query = query.eq("kind", "image");
  else if (filter === "videos") query = query.eq("kind", "video");
  else if (filter === "favorites") query = query.eq("favorite", true);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: "Could not load generation history." }, { status: 500 });

  const rows = data || [];
  let assetUrls = new Map<string, string>();
  const withAssets = rows.filter((row) => row.asset_path);
  if (withAssets.length > 0) {
    try {
      const admin = createAdminClient();
      const signed = await Promise.all(
        withAssets.map(async (row) => {
          const { data: signedData, error: signError } = await admin.storage
            .from("lumi-assets")
            .createSignedUrl(row.asset_path as string, 3600);
          return signError || !signedData ? null : [row.id, signedData.signedUrl] as const;
        })
      );
      assetUrls = new Map(signed.filter((entry): entry is readonly [string, string] => entry !== null));
    } catch {
      assetUrls = new Map();
    }
  }

  return NextResponse.json({
    generations: rows.map((row) => ({
      ...row,
      assetUrl: row.asset_path ? assetUrls.get(row.id) ?? null : null
    }))
  });
}

export async function POST(request: Request) {
  const ipLimit = rateLimit("gen:ip", clientIp(request), 30, 60_000);
  if (!ipLimit.ok) return tooManyResponse(ipLimit.retryAfterSeconds, "generation requests");
  let body: unknown;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const parsed = generationRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid generation request.", details: parsed.error.flatten() }, { status: 422 });
  }
  const { kind, prompt, settings, referenceAssetPath, referenceAssetPaths, endAssetPath, videoAssetPath, extendedFrom, sensitiveConsent, loras } = parsed.data;
  const inputAssetPaths = referenceAssetPaths?.length ? referenceAssetPaths : referenceAssetPath ? [referenceAssetPath] : [];
  const primaryReferencePath = inputAssetPaths[0];
  const toolSlug = (parsed.data as { toolSlug?: string }).toolSlug;
  const loraRefs = sanitizeLoraRefs(loras);

  const model = getModel(settings.modelId);
  if (!model) return NextResponse.json({ error: `Unknown model "${settings.modelId}".` }, { status: 400 });
  if (isLegacyModel(settings.modelId)) return NextResponse.json({ error: "This engine has been retired. Select Qwen Image 3.0 Pro or Wan 3.0 for new generations." }, { status: 410 });
  if (model.modality !== kind) {
    return NextResponse.json({ error: `Model ${model.label} produces ${model.modality}, not ${kind}.` }, { status: 400 });
  }
  if (model.provider === "qwen-nsfw-lora" && !settings.sensitive) {
    return NextResponse.json({ code: "SENSITIVE_CONSENT_REQUIRED", error: "The Qwen adult model requires NEXORA's 18+ consent gate." }, { status: 428 });
  }
  if (kind === "video" && model.capabilities.directDuration && !model.durations.includes(settings.durationSeconds)) {
    return NextResponse.json({ error: `${model.label} does not support ${settings.durationSeconds}s clips.` }, { status: 400 });
  }
  if (kind === "video" && settings.durationSeconds === 0) {
    return NextResponse.json({ error: "Video generations need a duration." }, { status: 400 });
  }
  if (loraRefs.length > 0 && !model.capabilities.loras) {
    return NextResponse.json({ error: `${model.label} does not accept LoRA adapters. Switch to FLUX.1 Dev [LoRA] (image) or LTX-Video (video).` }, { status: 400 });
  }
  if (inputAssetPaths.length > (model.capabilities.maxReferenceImages ?? 1)) {
    return NextResponse.json({ error: `${model.label} accepts up to ${model.capabilities.maxReferenceImages ?? 1} reference image(s).` }, { status: 400 });
  }
  if (model.provider === "qwen-image" && inputAssetPaths.length > 0 && settings.sensitive) {
    return NextResponse.json({ code: "SENSITIVE_REFERENCE_EDIT_DISABLED", error: "Sensitive-content generation is disabled for uploaded-image editing." }, { status: 403 });
  }
  if (!model.capabilities.imageToVideo && !model.capabilities.referenceImage && (inputAssetPaths.length > 0 || endAssetPath)) {
    return NextResponse.json({ error: `${model.label} does not accept reference images.` }, { status: 400 });
  }
  if (endAssetPath && !primaryReferencePath) {
    return NextResponse.json({ error: "An end frame requires a start frame." }, { status: 400 });
  }
  if (!model.capabilities.startEndFrame && endAssetPath) {
    return NextResponse.json({ error: `${model.label} does not accept an end frame.` }, { status: 400 });
  }
  if (!model.capabilities.videoExtend && videoAssetPath) {
    return NextResponse.json({ error: `${model.label} cannot extend an existing clip.` }, { status: 400 });
  }

  // 18+ sensitive content gate — explicit, opt-in, and never simulated.
  if (settings.sensitive) {
    if (!sensitiveEnabled()) {
      return NextResponse.json({
        code: "SENSITIVE_CONTENT_DISABLED",
        error: "Sensitive-content generation is disabled on this deployment (NEXORA_ALLOW_SENSITIVE)."
      }, { status: 403 });
    }
    if (!sensitiveConsent) {
      return NextResponse.json({
        code: "SENSITIVE_CONSENT_REQUIRED",
        error: "Confirm you are 18+ and accept the content rules before running sensitive generations."
      }, { status: 428 });
    }
  }

  if (!providerReady(model)) {
    return NextResponse.json({
      code: "PROVIDER_NOT_CONFIGURED",
      error: new ProviderNotConfiguredError(model.provider).message
    }, { status: 503 });
  }

  let supabase;
  try { supabase = await createClient(); } catch {
    return NextResponse.json({ error: "Authentication service is unavailable." }, { status: 503 });
  }
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Sign in to create media." }, { status: 401 });
  const userLimit = rateLimit("gen:user", user.id, 12, 60_000);
  if (!userLimit.ok) return tooManyResponse(userLimit.retryAfterSeconds, "generation requests");
  const ageAdmin = createAdminClient();
  const { data: ageProfile, error: ageProfileError } = await ageAdmin.from("profiles")
    .select("age_verified_at, suspended_at, suspended_reason").eq("id", user.id).single();
  if (ageProfileError || !ageProfile?.age_verified_at) {
    return NextResponse.json({ code: "AGE_VERIFICATION_REQUIRED", error: "Complete NEXORA's 18+ age verification before using this feature." }, { status: 403 });
  }
  if (ageProfile.suspended_at) {
    await writeAudit({ actorId: user.id, action: "suspended_user_blocked", targetType: "generation", detail: { reason: ageProfile.suspended_reason ?? null } });
    return NextResponse.json({
      code: "ACCOUNT_SUSPENDED",
      error: "This account is suspended and cannot run generations. Contact support to appeal.",
    }, { status: 403 });
  }
  if (toolSlug) {
    const { data: toolOverride } = await ageAdmin.from("tool_overrides").select("disabled, reason").eq("slug", toolSlug).maybeSingle();
    if (toolOverride?.disabled) {
      return NextResponse.json({
        code: "TOOL_DISABLED",
        error: `This tool is temporarily disabled by NEXORA moderation${toolOverride.reason ? ` — ${toolOverride.reason}` : "."}`,
      }, { status: 403 });
    }
  }
  const screen = inputAssetPaths.length > 0 ? screenReferenceEditPrompt(prompt) : screenPrompt(prompt);
  if (!screen.ok) {
    await writeAudit({
      actorId: user.id, action: "prompt_blocked", targetType: "prompt", targetId: screen.category,
      detail: { category: screen.category, prompt: prompt.slice(0, 300), tool: settings.modelId },
    });
    return NextResponse.json({
      code: "PROHIBITED_CONTENT",
      category: screen.category,
      error: screenErrorMessage(screen.category),
    }, { status: 422 });
  }


  const admin = createAdminClient();
  const signInput = async (
    path: string | undefined,
    expectedKind: "image" | "video"
  ): Promise<string | undefined> => {
    if (!path) return undefined;
    if (path.includes("..") || path.startsWith("/") || path.includes("\\")) {
      throw new Error("Reference asset path is invalid.");
    }

    // Fresh uploads live in the user's inputs folder. Completed generations are
    // stored under their generation ID, so authorize those by exact DB ownership.
    const isFreshUpload = expectedKind === "image" && path.startsWith(`${user.id}/inputs/`);
    if (!isFreshUpload) {
      const { data: ownedAsset, error: ownershipError } = await supabase
        .from("generations")
        .select("id")
        .eq("user_id", user.id)
        .eq("asset_path", path)
        .eq("kind", expectedKind)
        .eq("status", "succeeded")
        .maybeSingle();
      if (ownershipError || !ownedAsset) {
        throw new Error("This generated asset is unavailable or does not belong to this account.");
      }
    }

    const { data, error } = await admin.storage.from("lumi-assets").createSignedUrl(path, 3600);
    if (error || !data) throw new Error("Reference media is missing or unavailable.");
    return data.signedUrl;
  };

  let referenceImageUrl: string | undefined;
  let referenceImageUrls: string[] = [];
  let endImageUrl: string | undefined;
  let videoUrl: string | undefined;
  try {
    referenceImageUrls = (await Promise.all(inputAssetPaths.map((path) => signInput(path, "image")))).filter((url): url is string => Boolean(url));
    referenceImageUrl = referenceImageUrls[0];
    endImageUrl = await signInput(endAssetPath, "image");
    videoUrl = await signInput(videoAssetPath, "video");
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Invalid reference asset." }, { status: 400 });
  }

  const costSettings = { ...settings, modality: kind };
  const amount = creditCost(costSettings);
  const { data: job, error: insertError } = await supabase.from("generations")
    .insert({
      user_id: user.id,
      kind,
      prompt,
      aspect_ratio: settings.aspectRatio,
      reference_asset_path: primaryReferencePath || null,
      status: "queued",
      provider: model.provider,
      model_id: model.id,
      settings,
      // Keep the initial row at zero so the authenticated INSERT RLS policy passes.
      // reserve_generation_credits() deducts the balance and sets credits_reserved atomically.
      extended_from: extendedFrom || null,
    })
    .select("id, status, created_at").single();
  if (insertError || !job) return NextResponse.json({ error: "Could not create a generation job." }, { status: 500 });

  const { error: reserveError } = await supabase.rpc("reserve_generation_credits", {
    p_generation_id: job.id, p_amount: amount,
  });
  if (reserveError) {
    await supabase.from("generations").delete().eq("id", job.id);
    const insufficient = reserveError.message.includes("INSUFFICIENT_CREDITS");
    return NextResponse.json({
      error: insufficient ? `You do not have enough credits. This run costs ${amount} (${costBreakdown(costSettings)}).` : "Could not reserve generation credits."
    }, { status: insufficient ? 402 : 500 });
  }

  try {
    const providerJob = await startProviderJob({
      prompt,
      imageUrl: referenceImageUrl,
      imageUrls: referenceImageUrls.length > 1 ? referenceImageUrls : undefined,
      endImageUrl,
      videoUrl,
      loras: loraRefs.length > 0 ? loraRefs : undefined,
      settings: { ...settings, modality: kind },
    }, model);

    const nextStatus = providerJob.status === "failed" || providerJob.status === "canceled"
      ? "failed"
      : providerJob.status === "succeeded" ? "storage_failed" : "processing";

    const { error: updateError } = await admin.from("generations").update({
      provider_prediction_id: providerJob.providerJobId,
      provider_status: providerJob.status,
      status: nextStatus,
      provider_output: providerJob.outputUrl ? { url: providerJob.outputUrl } : null,
      error_message: providerJob.error ?? null,
      updated_at: new Date().toISOString(),
    }).eq("id", job.id).eq("user_id", user.id);
    if (updateError) {
      throw new Error("The provider accepted the request but the job state could not be saved. Contact support with job ID " + job.id);
    }

    if (nextStatus === "failed") {
      await admin.rpc("refund_generation_credits", {
        p_user_id: user.id, p_generation_id: job.id, p_amount: amount, p_reason: "provider_failed_on_submit",
      });
    }
    return NextResponse.json({ id: job.id, status: nextStatus, providerStatus: providerJob.status }, { status: 202 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The provider request failed.";
    const isUnconfigured = error instanceof ProviderNotConfiguredError;
    try {
      const admin2 = createAdminClient();
      await admin2.from("generations").update({
        status: "failed", error_message: message, updated_at: new Date().toISOString(),
      }).eq("id", job.id).eq("user_id", user.id);
      await admin2.rpc("refund_generation_credits", {
        p_user_id: user.id, p_generation_id: job.id, p_amount: amount, p_reason: "provider_submission_failed",
      });
    } catch {
      // Preserve the original provider error; an operator can reconcile a failed refund from the ledger.
    }
    return NextResponse.json({
      code: isUnconfigured ? "PROVIDER_NOT_CONFIGURED" : "PROVIDER_REQUEST_FAILED",
      error: message,
      jobId: job.id,
    }, { status: isUnconfigured ? 503 : 502 });
  }
}
