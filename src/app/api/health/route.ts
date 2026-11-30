import { NextResponse } from "next/server";
import { publicCatalog, getModel, providerReady } from "@/lib/providers";
import { grokConfigured } from "@/lib/providers/grok";
import { qwenChatConfigured } from "@/lib/providers/qwen-chat";
import { omegaConfigured } from "@/lib/providers/omega";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Read-only deployment health: which keys the running instance can see.
 * Only booleans and key NAMES are returned — never a value, prefix or length.
 */
const SUPABASE_KEYS = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
] as const;

const PROVIDER_KEYS = [
  "NEXORA_GROK_API_KEY",
  "NEXORA_QWEN_API_KEY",
  "NEXORA_QWEN_IMAGE_API_KEY",
  "DASHSCOPE_API_KEY",
  "NEXORA_WAN_API_KEY",
  "OMEGA_API_KEY",
  "VENICE_API_KEY",
  "GEMINI_API_KEY",
  "NEXORA_LLM_API_KEY",
  "NEXORA_IMAGE_API_KEY",
] as const;

const APP_KEYS = [
  "NEXT_PUBLIC_APP_URL",
  "NEXORA_AGE_COOKIE_SECRET",
  "NEXORA_ALLOW_SENSITIVE",
] as const;

function present(name: string): boolean {
  const value = process.env[name];
  return typeof value === "string" && value.trim().length > 0;
}

function presence(names: readonly string[]) {
  const keys: Record<string, boolean> = {};
  const missing: string[] = [];
  for (const name of names) {
    const isPresent = present(name);
    keys[name] = isPresent;
    if (!isPresent) missing.push(name);
  }
  return { keys, missing };
}

export async function GET() {
  const supabase = presence(SUPABASE_KEYS);
  const providers = presence(PROVIDER_KEYS);
  const app = presence(APP_KEYS);

  const readyModels: { id: string; modality: "image" | "video" }[] = [];
  for (const entry of publicCatalog()) {
    const model = getModel(entry.id);
    if (model && providerReady(model)) readyModels.push({ id: model.id, modality: model.modality });
  }

  const capabilities = {
    supabaseAuth: supabase.keys.NEXT_PUBLIC_SUPABASE_URL && supabase.keys.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    supabaseServer: supabase.keys.NEXT_PUBLIC_SUPABASE_URL && supabase.keys.SUPABASE_SERVICE_ROLE_KEY,
    imageGeneration: readyModels.some((model) => model.modality === "image"),
    videoGeneration: readyModels.some((model) => model.modality === "video"),
    chat: grokConfigured() || qwenChatConfigured() || Boolean(process.env.VENICE_API_KEY) || omegaConfigured(),
    ageGate: app.keys.NEXORA_AGE_COOKIE_SECRET,
  };

  const ok =
    capabilities.supabaseAuth &&
    capabilities.supabaseServer &&
    capabilities.ageGate &&
    (capabilities.imageGeneration || capabilities.videoGeneration);

  return NextResponse.json(
    {
      ok,
      checkedAt: new Date().toISOString(),
      env: {
        supabase: supabase.keys,
        providers: providers.keys,
        app: app.keys,
      },
      missing: {
        supabase: supabase.missing,
        providers: providers.missing,
        app: app.missing,
      },
      capabilities,
      models: {
        ready: readyModels.length,
        ids: readyModels.map((model) => model.id),
      },
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
