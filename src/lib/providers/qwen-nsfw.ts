import type { GenerationProvider, ProviderJob, StartJobArgs } from "./types";
import { ProviderNotConfiguredError } from "./types";

const DEFAULT_BASE = "https://sexybaron69-nsfw-lora-qwen-image-2-1-demo.hf.space";
function baseUrl() {
  return (process.env.NEXORA_QWEN_NSFW_BASE_URL || DEFAULT_BASE).replace(/\/$/, "");
}
export function qwenNsfwConfigured() {
  return /^(true|1|yes)$/i.test(process.env.NEXORA_QWEN_NSFW_ENABLED || "") &&
    /^(true|1|yes)$/i.test(process.env.NEXORA_ALLOW_SENSITIVE || "");
}

type GradioFile = { url?: string | null; path?: string | null; orig_name?: string | null };
type GradioCompletion = {
  msg?: string;
  output?: { data?: unknown[]; error?: string | null };
  data?: unknown[];
  error?: string;
};

function extractCompletion(raw: string): GradioCompletion {
  const dataLines = raw.split(/\r?\n/).filter((line) => line.startsWith("data:"));
  for (const line of dataLines.reverse()) {
    const value = line.slice(5).trim();
    if (!value || value === "[DONE]") continue;
    try {
      const parsed = JSON.parse(value) as GradioCompletion;
      if (Array.isArray(parsed)) return { msg: "process_completed", data: parsed };
      if (parsed && typeof parsed === "object") return parsed;
    } catch {
      // Ignore non-JSON keep-alive frames and inspect the preceding event.
    }
  }
  throw new Error("The Qwen NSFW Space returned an unreadable generation event.");
}

function resultUrl(event: GradioCompletion): string | undefined {
  const findFile = (value: unknown): string | undefined => {
    if (Array.isArray(value)) {
      for (const item of value) {
        const found = findFile(item);
        if (found) return found;
      }
      return undefined;
    }
    if (typeof value === "string") return /^https:\/\//i.test(value) ? value : undefined;
    if (value && typeof value === "object") {
      const file = value as GradioFile;
      if (file.url && /^https:\/\//i.test(file.url)) return file.url;
      if (file.url?.startsWith("/")) return `${baseUrl()}${file.url}`;
      if (file.path) return `${baseUrl()}/gradio_api/file=${encodeURIComponent(file.path)}`;
    }
    return undefined;
  };
  return findFile(event.output?.data ?? event.data);
}
async function readEvent(eventId: string): Promise<ProviderJob> {
  let raw: string;
  try {
    const response = await fetch(
      `${baseUrl()}/gradio_api/call/generate/${encodeURIComponent(eventId)}`,
      { cache: "no-store", signal: AbortSignal.timeout(7_500) }
    );
    raw = await response.text();
    if (!response.ok) throw new Error(`Qwen NSFW Space polling failed (HTTP ${response.status}).`);
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      return { providerJobId: `qwen-nsfw:${eventId}`, status: "processing" };
    }
    throw error;
  }
  const event = extractCompletion(raw);
  if (event.msg === "process_completed" || event.output?.data) {
    if (event.output?.error || event.error) {
      return { providerJobId: `qwen-nsfw:${eventId}`, status: "failed", error: event.output?.error || event.error || "The Space reported a generation error." };
    }
    const outputUrl = resultUrl(event);
    if (!outputUrl) return { providerJobId: `qwen-nsfw:${eventId}`, status: "failed", error: "The Space completed without returning a public image URL." };
    return { providerJobId: `qwen-nsfw:${eventId}`, status: "succeeded", outputUrl };
  }
  if (event.msg === "process_errored") {
    return { providerJobId: `qwen-nsfw:${eventId}`, status: "failed", error: event.error || "The Qwen NSFW Space failed the generation." };
  }
  return { providerJobId: `qwen-nsfw:${eventId}`, status: "processing" };
}

export const qwenNsfwProvider: GenerationProvider = {
  kind: "qwen-nsfw-lora",
  async start(args: StartJobArgs): Promise<ProviderJob> {
    if (!qwenNsfwConfigured()) throw new ProviderNotConfiguredError("qwen-nsfw-lora");
    if (!args.settings.sensitive) throw new Error("The Qwen NSFW engine requires NEXORA's 18+ consent gate.");
    if (args.imageUrl) throw new Error("This Qwen NSFW Space currently supports text-to-image only; reference images are not accepted.");
    const aspect = args.settings.aspectRatio;
    const size = args.settings.resolution === "480p"
      ? "Quick 512×512"
      : aspect === "1:1"
        ? "Square 1024×1024"
        : aspect === "9:16" || aspect === "3:4"
          ? "Portrait 768×1344"
          : "Landscape 1344×768";
    const payload = {
      prompt: args.prompt,
      adult_ok: true,
      strength: args.settings.nsfwLoraStrength ?? 1,
      steps: args.settings.nsfwSteps ?? 30,
      size,
      seed: args.settings.nsfwSeed ?? -1,
    };
    const response = await fetch(`${baseUrl()}/gradio_api/call/v2/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(45_000),
    });
    const raw = await response.text();
    if (!response.ok) throw new Error(`Qwen NSFW Space rejected the request (HTTP ${response.status}).`);
    let result: { event_id?: string };
    try { result = JSON.parse(raw) as { event_id?: string }; } catch {
      throw new Error("Qwen NSFW Space returned an invalid submission response.");
    }
    if (!result.event_id) throw new Error("Qwen NSFW Space did not return a trackable event ID.");
    return { providerJobId: `qwen-nsfw:${result.event_id}`, status: "processing" };
  },
  async get(providerJobId: string): Promise<ProviderJob> {
    if (!qwenNsfwConfigured()) throw new ProviderNotConfiguredError("qwen-nsfw-lora");
    const eventId = providerJobId.replace(/^qwen-nsfw:/, "");
    if (!eventId || eventId === providerJobId) {
      return { providerJobId, status: "failed", error: "The saved Qwen NSFW event ID is invalid." };
    }
    return readEvent(eventId);
  },
};
