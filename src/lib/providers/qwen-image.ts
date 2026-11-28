import type { GenerationProvider, ModelEntry, ProviderJob, StartJobArgs } from "./types";
import { ProviderNotConfiguredError } from "./types";

const BASE = "https://ap-southeast-1.maas.qwencloudapi.com/compatible-mode/v1";
function base() { return (process.env.NEXORA_QWEN_IMAGE_BASE_URL || BASE).replace(/\/$/, ""); }
function key() { return process.env.NEXORA_QWEN_IMAGE_API_KEY || process.env.DASHSCOPE_API_KEY || ""; }
export function qwenImageConfigured() { return Boolean(key()); }

export const qwenImageProvider: GenerationProvider = {
  kind: "qwen-image",
  async start(args: StartJobArgs, model: ModelEntry): Promise<ProviderJob> {
    const apiKey = key();
    if (!apiKey) throw new ProviderNotConfiguredError("qwen-image");
    const size = args.settings.resolution === "1080p" ? "1536x1536" : "1024x1024";
    const response = await fetch(`${base()}/images/generations`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: model.endpointModelId || "qwen-image-3.0-pro",
        prompt: args.prompt,
        n: 1,
        size,
        prompt_extend: true,
        ...(args.imageUrl ? { image: args.imageUrl } : {}),
      }),
      signal: AbortSignal.timeout(600_000),
    });
    const raw = await response.text();
    let body: { data?: { url?: string; b64_json?: string }[]; error?: { message?: string } | string };
    try { body = JSON.parse(raw); } catch { throw new Error(`Qwen Image returned invalid JSON (HTTP ${response.status}).`); }
    if (!response.ok) {
      const detail = typeof body.error === "string" ? body.error : body.error?.message;
      throw new Error(`Qwen Image API ${response.status}: ${detail || response.statusText}`);
    }
    const item = body.data?.[0];
    const outputUrl = item?.url || (item?.b64_json ? `data:image/png;base64,${item.b64_json}` : undefined);
    if (!outputUrl) throw new Error("Qwen Image completed without returning an image URL or image data.");
    return { providerJobId: `qwen-image-${crypto.randomUUID()}`, status: "succeeded", outputUrl };
  },
  async get(providerJobId: string): Promise<ProviderJob> {
    return { providerJobId, status: "succeeded" };
  },
};
