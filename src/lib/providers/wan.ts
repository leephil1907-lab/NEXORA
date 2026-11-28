import type { GenerationProvider, ModelEntry, ProviderJob, StartJobArgs } from "./types";
import { ProviderNotConfiguredError } from "./types";

const DEFAULT_BASE = "https://ap-southeast-1.maas.qwencloudapi.com/api/v1";
function base() { return (process.env.NEXORA_WAN_BASE_URL || DEFAULT_BASE).replace(/\/$/, ""); }
function key() { return process.env.NEXORA_WAN_API_KEY || process.env.DASHSCOPE_API_KEY || ""; }
export function wanConfigured() { return Boolean(key()); }

type WanTask = {
  request_id?: string;
  output?: { task_id?: string; task_status?: string; video_url?: string; message?: string; code?: string };
  code?: string;
  message?: string;
};

async function call(path: string, init: RequestInit = {}): Promise<WanTask> {
  const apiKey = key();
  if (!apiKey) throw new ProviderNotConfiguredError("wan-video");
  const response = await fetch(base() + path, {
    ...init,
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", ...(init.headers || {}) },
    signal: init.signal || AbortSignal.timeout(60_000),
  });
  const raw = await response.text();
  let body: WanTask;
  try { body = JSON.parse(raw); } catch { throw new Error(`Wan API returned invalid JSON (HTTP ${response.status}).`); }
  if (!response.ok) throw new Error(`Wan API ${response.status}: ${body.message || body.output?.message || response.statusText}`);
  return body;
}

function resolution(value: string): string {
  return value === "1080p" ? "1080P" : value === "480p" ? "480P" : "720P";
}
function ratio(value: string): string {
  return ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"].includes(value) ? value : "adaptive";
}

export const wanVideoProvider: GenerationProvider = {
  kind: "wan-video",
  async start(args: StartJobArgs, model: ModelEntry): Promise<ProviderJob> {
    if (!key()) throw new ProviderNotConfiguredError("wan-video");
    const media: { type: string; url: string }[] = [];
    if (args.imageUrl) media.push({ type: "first_frame", url: args.imageUrl });
    if (args.endImageUrl) media.push({ type: "last_frame", url: args.endImageUrl });
    if (args.videoUrl) throw new Error("Wan video extension requires the reference-video workflow; this Studio adapter currently supports text-to-video and first/last-frame image-to-video.");
    const movement = args.settings.cameraMovement === "static" ? "" : ` Camera movement: ${args.settings.cameraMovement.replace(/-/g, " ")}.`;
    const body = await call("/services/aigc/video-generation/video-synthesis", {
      method: "POST",
      headers: { "X-DashScope-Async": "enable" },
      body: JSON.stringify({
        model: model.endpointModelId || "wan3.0-video",
        input: { prompt: args.prompt + movement, ...(media.length ? { media } : {}) },
        parameters: {
          resolution: resolution(args.settings.resolution),
          ratio: media.length ? "adaptive" : ratio(args.settings.aspectRatio),
          duration: Math.min(30, Math.max(2, args.settings.durationSeconds || 5)),
          audio: args.settings.audio,
          prompt_extend: true,
        },
      }),
    });
    const taskId = body.output?.task_id;
    if (!taskId) throw new Error("Wan accepted no task ID; generation cannot be tracked safely.");
    return { providerJobId: taskId, status: "processing" };
  },
  async get(providerJobId: string): Promise<ProviderJob> {
    const body = await call(`/tasks/${encodeURIComponent(providerJobId)}`, { method: "GET" });
    const output = body.output || {};
    const state = String(output.task_status || "").toUpperCase();
    if (state === "SUCCEEDED" || state === "SUCCESS" || state === "COMPLETED") {
      if (!output.video_url) return { providerJobId, status: "failed", error: "Wan task completed without a video URL." };
      return { providerJobId, status: "succeeded", outputUrl: output.video_url };
    }
    if (state === "FAILED" || state === "CANCELED" || state === "CANCELLED" || state === "UNKNOWN") {
      return { providerJobId, status: "failed", error: output.message || body.message || "Wan video generation failed." };
    }
    return { providerJobId, status: "processing" };
  },
};
