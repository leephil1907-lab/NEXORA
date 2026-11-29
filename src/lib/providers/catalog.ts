import type { ModelEntry, ModelCapabilities } from "./types";

const cap = (partial: Partial<ModelCapabilities>): ModelCapabilities => ({
  textToVideo: false,
  imageToVideo: false,
  referenceImage: false,
  startEndFrame: false,
  videoExtend: false,
  audio: false,
  negativePrompt: false,
  directGuidance: false,
  directDuration: false,
  directResolution: false,
  directAspect: false,
  loras: false,
  ...partial,
});

/** Only real provider-backed media models are listed here. */
export const MODEL_CATALOG: ModelEntry[] = [
  {
    id: "qwen-image-3.0-pro",
    label: "Qwen Image 3.0 Pro",
    modality: "image",
    provider: "qwen-image",
    endpointModelId: "qwen-image-3.0-pro",
    source: "QwenCloud · Qwen Image 3.0 Pro",
    tagline: "Text-to-image and reference-guided image editing.",
    durations: [0],
    resolutions: ["720p", "1080p"],
    capabilities: cap({ referenceImage: true, directResolution: true, directAspect: true }),
  },
  {
    id: "qwen-image-2.1-pro-edit",
    label: "Qwen Image 2.1 Pro · Multi-Reference Edit",
    modality: "image",
    provider: "qwen-image",
    endpointModelId: "qwen-image-2.1-pro",
    source: "QwenCloud · Qwen Image 2.1 Pro",
    tagline: "Edit and combine up to 10 uploaded reference images with one instruction.",
    durations: [0],
    resolutions: ["720p", "1080p"],
    capabilities: cap({ referenceImage: true, maxReferenceImages: 10, directResolution: true, directAspect: true }),
  },
  {
    id: "wan3.0-video",
    label: "Wan 3.0 Video",
    modality: "video",
    provider: "wan-video",
    endpointModelId: "wan3.0-video",
    source: "QwenCloud · Wan 3.0",
    tagline: "Text-to-video and first/last-frame image-to-video with native audio.",
    durations: [5, 10, 15, 20, 25, 30],
    resolutions: ["480p", "720p", "1080p"],
    capabilities: cap({ textToVideo: true, imageToVideo: true, referenceImage: true, startEndFrame: true, audio: true, directDuration: true, directResolution: true, directAspect: true }),
  },
  {
    id: "qwen-image-2.1-nsfw-lora",
    label: "Qwen Image 2.1 · Adult LoRA",
    modality: "image",
    provider: "qwen-nsfw-lora",
    endpointModelId: "qwen-image-2.1-nsfw-lora",
    source: "Hugging Face Space · Qwen Image NSFW LoRA",
    tagline: "Fictional adult text-to-image generation with adjustable LoRA strength and steps.",
    durations: [0],
    resolutions: ["720p"],
    capabilities: cap({ directResolution: true, directAspect: true }),
  },
];

export const ASSISTANT_CATALOG = [
  {
    id: "grok-4.7",
    label: "Grok 4.7",
    source: "World3 RouterLink · Responses API",
    deployment: "Primary hosted reasoning provider. Configure NEXORA_GROK_API_KEY on the server.",
  },
  {
    id: "qwen4-max",
    label: "Qwen4-Max",
    source: "World3 RouterLink · Responses API",
    deployment: "Secondary reasoning provider. Confirm qwen4-max is enabled in the RouterLink model catalog.",
  },
] as const;

const LEGACY_MODELS: ModelEntry[] = [
  {
    id: "gemini-3.1-flash-lite-image",
    label: "Retired Gemini image job",
    modality: "image",
    provider: "gemini-image",
    endpointModelId: "gemini-3.1-flash-lite-image",
    source: "Legacy job recovery only",
    tagline: "Not available for new generations.",
    durations: [0],
    resolutions: ["1080p"],
    capabilities: cap({ referenceImage: true, directAspect: true }),
  },
  {
    id: "gemini-omni-1.2-flash",
    label: "Retired Gemini video job",
    modality: "video",
    provider: "gemini-video",
    endpointModelId: "gemini-omni-1.2-flash",
    source: "Legacy job recovery only",
    tagline: "Not available for new generations.",
    durations: [5, 10],
    resolutions: ["720p", "1080p"],
    capabilities: cap({ textToVideo: true, imageToVideo: true, startEndFrame: true, audio: true, directDuration: true, directResolution: true, directAspect: true }),
  },
];

export function isLegacyModel(id: string): boolean {
  return LEGACY_MODELS.some((model) => model.id === id);
}

export function getModel(id: string): ModelEntry | undefined {
  return MODEL_CATALOG.find((model) => model.id === id) || LEGACY_MODELS.find((model) => model.id === id);
}

export function publicCatalog() {
  return MODEL_CATALOG.map((model) => ({
    id: model.id,
    label: model.label,
    modality: model.modality,
    provider: model.provider,
    source: model.source,
    tagline: model.tagline,
    durations: model.durations,
    resolutions: model.resolutions,
    capabilities: model.capabilities,
  }));
}
