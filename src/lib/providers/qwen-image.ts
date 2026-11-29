import type { GenerationProvider, ModelEntry, ProviderJob, StartJobArgs } from "./types";
import { ProviderNotConfiguredError } from "./types";

const API_ROOT = "https://ap-southeast-1.maas.qwencloudapi.com/api/v1";
const COMPAT_ROOT = "https://ap-southeast-1.maas.qwencloudapi.com/compatible-mode/v1";
function apiRoot() { return (process.env.NEXORA_QWEN_IMAGE_BASE_URL || API_ROOT).replace(/\/$/, ""); }
function compatRoot() { return (process.env.NEXORA_QWEN_IMAGE_COMPATIBLE_BASE_URL || COMPAT_ROOT).replace(/\/$/, ""); }
function key() { return process.env.NEXORA_QWEN_IMAGE_API_KEY || process.env.DASHSCOPE_API_KEY || ""; }
export function qwenImageConfigured() { return Boolean(key()); }

function sizeFor(ratio: string, high: boolean) {
  const sizes: Record<string, [number, number]> = {
    "16:9": [high ? 1920 : 1280, high ? 1080 : 720],
    "9:16": [high ? 1080 : 720, high ? 1920 : 1280],
    "1:1": [high ? 1920 : 1024, high ? 1920 : 1024],
    "4:3": [high ? 1440 : 960, high ? 1080 : 720],
    "3:4": [high ? 1080 : 720, high ? 1440 : 960],
    "21:9": [high ? 2048 : 1344, high ? 872 : 576],
  };
  const [w, h] = sizes[ratio] || sizes["1:1"];
  return `${w}*${h}`;
}
type QwenImageResponse = {
  error?: string | { message?: string };
  message?: string;
  output?: {
    task_id?: string;
    task_status?: string;
    message?: string;
    code?: string;
    results?: { url?: string }[];
  };
  data?: { url?: string; b64_json?: string }[];
};

async function parseResponse(response: Response): Promise<QwenImageResponse> {
  const raw = await response.text();
  let body: QwenImageResponse;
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

    // Async Qwen Image task API is used for text-to-image.
    if (!args.imageUrl) {
      const response = await fetch(`${apiRoot()}/services/aigc/image-generation/generation`, {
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

    // Official Qwen Images-compatible endpoint supports one or multiple reference images.
    const referenceImages = args.imageUrls?.length ? args.imageUrls : [args.imageUrl];
    const response = await fetch(`${compatRoot()}/images/generations`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: model.endpointModelId || "qwen-image-3.0-pro",
        prompt: args.prompt,
        image: referenceImages.length > 1 ? referenceImages : referenceImages[0],
        n: 1,
        size: sizeFor(args.settings.aspectRatio, args.settings.resolution === "1080p").replace("*", "x"),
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
    const response = await fetch(`${apiRoot()}/tasks/${encodeURIComponent(taskId)}`, {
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
    if (state === "FAILED" || state === "CANCELED" || state === "UNKNOWN") {
      return { providerJobId, status: "failed", error: output.message || output.code || "Qwen Image generation failed." };
    }
    return { providerJobId, status: "processing" };
  },
};
