import { customImageProvider, assistantConfigured, customImageConfigured, chatComplete } from "./custom";
import { geminiImageProvider, geminiVideoProvider } from "./gemini";
import { qwenImageProvider, qwenImageConfigured } from "./qwen-image";
import { qwenNsfwProvider, qwenNsfwConfigured } from "./qwen-nsfw";
import { wanVideoProvider, wanConfigured } from "./wan";
import { getModel, isLegacyModel, MODEL_CATALOG, ASSISTANT_CATALOG, publicCatalog } from "./catalog";
import type { GenerationProvider, ModelEntry, ProviderJob, StartJobArgs, ProviderJobStatus } from "./types";
import { ProviderNotConfiguredError } from "./types";

export {
  getModel, isLegacyModel, MODEL_CATALOG, ASSISTANT_CATALOG, publicCatalog,
  assistantConfigured, customImageConfigured, chatComplete,
  qwenImageConfigured, qwenNsfwConfigured, wanConfigured, ProviderNotConfiguredError,
};
export type { ModelEntry, ProviderJob, StartJobArgs, ProviderJobStatus };
export function geminiConfigured(): boolean { return Boolean(process.env.GEMINI_API_KEY); }

export function providerFor(model: ModelEntry): GenerationProvider {
  switch (model.provider) {
    case "custom-image": return customImageProvider;
    case "gemini-image": return geminiImageProvider;
    case "gemini-video": return geminiVideoProvider;
    case "qwen-image": return qwenImageProvider;
    case "qwen-nsfw-lora": return qwenNsfwProvider;
    case "wan-video": return wanVideoProvider;
    default: throw new ProviderNotConfiguredError(model.provider);
  }
}
export function providerReady(model: ModelEntry): boolean {
  switch (model.provider) {
    case "custom-image": return customImageConfigured();
    case "gemini-image":
    case "gemini-video": return false;
    case "qwen-image": return qwenImageConfigured();
    case "qwen-nsfw-lora": return qwenNsfwConfigured();
    case "wan-video": return wanConfigured();
    default: return false;
  }
}
export async function startProviderJob(args: StartJobArgs, model: ModelEntry): Promise<ProviderJob> {
  return providerFor(model).start(args, model);
}
export async function pollProviderJob(providerJobId: string, model: ModelEntry): Promise<ProviderJob> {
  return providerFor(model).get(providerJobId, model);
}
