import type { GenerationProvider, ModelEntry, ProviderJob, StartJobArgs } from "./types";
import { ProviderNotConfiguredError } from "./types";

const BASE = "https://ap-southeast-1.maas.qwencloudapi.com";
function base() { return (process.env.NEXORA_QWEN_IMAGE_BASE_URL || BASE).replace(/\/$/, ""); }
function key() { return process.env.NEXORA_QWEN_IMAGE_API_KEY || process.env.DASHSCOPE_API_KEY || ""; }
export function qwenImageConfigured() { return Boolean(key()); }

function sizeFor(ratio: string, high: boolean) {
  const sizes: Record<string, [number, number]> = {
    "16:9": [high ? 1536 : 1024, high ? 864 : 576],
    "9:16": [high ? 864 : 576, high ? 1536 : 1024],
    "1:1": [high ? 1536 : 1024, high ? 1536 : 1024],
    "4:3": [high ? 1536 : 1024, high ? 1152 : 768],
    "3:4": [high ? 1152 : 768, high ? 1536 : 1024],
    "21:9": [high ? 1792 : 1344, high ? 768 : 576],
  };
  const [w, h] = sizes[ratio] || sizes["1:1"];
  return `${w}x${h}`;
}
async function parseResponse(response: Response) {
  const raw = await response.text();
  let body: any;
  try { body = JSON.parse(raw); } catch { throw new Error(`Qwen Image returned invalid JSON (HTTP ${response.status}).`); }
  if (!response.ok) {
    const detail = typeof body.error === "string" ? body.error : body.error?.message || body.message;
    throw new Error(`Qwen Image API ${response.status}: ${detail || response.statusText}`);
  }
  return body;
}

export const qwenImageProvider: GenerationProvider = {
  kind: "qwen-image",
  async start(args: StartJobArgs, model: ModelEntry): Promise<ProviderJob> {
    const apiKey = key();
    if (!apiKey) throw new ProviderNotConfiguredError("qwen-image");

    // Qwen's async task API is the durable path for text-to-image.
    // Its documented async request accepts text prompts; reference-image editing
    // uses the documented OpenAI Images-compatible synchronous endpoint.
    if (!args.imageUrl) {
      const response = await fetch(`${base()}/api/v1/services/aigc/image-generation/generation`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}`, "X-DashScope-Async": "enable" },
        body: JSON.stringify({
          model: model.endpointModelId || "qwen-image-3.0-pro",
          input: { messages: [{ role: "user", content: [{ text: args.prompt }] }] },
          parameters: { size: sizeFor(args.settings.aspectRatio, args.settings.resolution === "1080p"), n: 1, prompt_extend: true },
        }),
        signal: AbortSignal.timeout(60_000),
      });
      const body = await parseResponse(response);
      const taskId = body.output?.task_id;
      if (!taskId) throw new Error("Qwen Image accepted no task ID; generation cannot be tracked safely.");
      return { providerJobId: `qwen-image-task:${taskId}`, status: "processing" };
    }

    const compatibleBase = process.env.NEXORA_QWEN_IMAGE_BASE_URL
      ? process.env.NEXORA_QWEN_IMAGE_BASE_URL.replace(/\/$/, "")
      : "https://ap-southeast-1.maas.qwencloudapi.com/compatible-mode/v1";
    const response = await fetch(`${compatibleBase}/images/generations`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: model.endpointModelId || "qwen-image-3.0-pro",
        prompt: args.prompt,
        image: args.imageUrl,
        n: 1,
        size: sizeFor(args.settings.aspectRatio, args.settings.resolution === "1080p"),
        prompt_extend: true,
      }),
      signal: AbortSignal.timeout(300_000),
    });
    const body = await parseResponse(response);
    const item = body.data?.[0];
    const outputUrl = item?.url || (item?.b64_json ? `data:image/png;base64,${item.b64_json}` : undefined);
    if (!outputUrl) throw new Error("Qwen Image editing returned no image URL or image data.");
    return { providerJobId: `qwen-image-sync:${crypto.randomUUID()}`, status: "succeeded", outputUrl };
  },
  async get(providerJobId: string): Promise<ProviderJob> {
    if (providerJobId.startsWith("qwen-image-sync:")) return { providerJobId, status: "succeeded" };
    const taskId = providerJobId.replace(/^qwen-image-task:/, "");
    const apiKey = key();
    if (!apiKey) throw new ProviderNotConfiguredError("qwen-image");
    const response = await fetch(`${base()}/api/v1/tasks/${encodeURIComponent(taskId)}`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(45_000),
    });
    const body = await parseResponse(response);
    const output = body.output || {};
    const state = String(output.task_status || "").toUpperCase();
    if (state === "SUCCEEDED") {
      const url = output.results?.[0]?.url;
      if (!url) return { providerJobId, status: "failed", error: "Qwen Image completed without returning an image URL." };
      return { providerJobId, status: "succeeded", outputUrl: url };
    }
    if (state === "FAILED" || state === "CANCELED") {
      return { providerJobId, status: "failed", error: output.message || output.code || "Qwen Image generation failed." };
    }
    return { providerJobId, status: "processing" };
  },
};
