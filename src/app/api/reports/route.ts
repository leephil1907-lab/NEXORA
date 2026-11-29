import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { rateLimit, tooManyResponse } from "@/lib/server/rate-limit";

export const runtime = "nodejs";

const reportSchema = z.object({
  generationId: z.string().uuid().optional(),
  targetUserId: z.string().uuid().optional(),
  reason: z.string().trim().min(3).max(500),
  details: z.string().trim().max(2000).optional(),
});

/** POST /api/reports — any signed-in, age-verified user can report content or a user. */
export async function POST(request: Request) {
  let supabase;
  try { supabase = await createClient(); } catch {
    return NextResponse.json({ error: "Authentication service is unavailable." }, { status: 503 });
  }
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to file a report." }, { status: 401 });
  const limit = rateLimit("report:user", user.id, 10, 60_000);
  if (!limit.ok) return tooManyResponse(limit.retryAfterSeconds, "reports");

  const body = await request.json().catch(() => null);
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid report.", details: parsed.error.flatten() }, { status: 422 });
  }
  const { generationId, targetUserId, reason, details } = parsed.data;
  if (!generationId && !targetUserId) {
    return NextResponse.json({ error: "A report must reference a generation or a user." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: ageProfile } = await admin.from("profiles").select("age_verified_at").eq("id", user.id).single();
  if (!ageProfile?.age_verified_at) {
    return NextResponse.json({ code: "AGE_VERIFICATION_REQUIRED", error: "Complete NEXORA's 18+ age verification first." }, { status: 403 });
  }

  let resolvedTarget: string | null = targetUserId ?? null;
  if (generationId) {
    const { data: gen } = await admin.from("generations").select("user_id").eq("id", generationId).single();
    if (!gen) return NextResponse.json({ error: "That generation does not exist." }, { status: 404 });
    resolvedTarget = resolvedTarget ?? gen.user_id;
  }

  const { error } = await admin.from("reports").insert({
    reporter_id: user.id,
    entity_type: generationId ? "generation" : "user",
    entity_id: generationId ?? resolvedTarget,
    reason,
    details: details ?? null,
  });
  if (error) return NextResponse.json({ error: "The report could not be saved." }, { status: 500 });
  return NextResponse.json({ ok: true }, { status: 201 });
}
