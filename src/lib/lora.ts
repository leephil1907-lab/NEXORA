/**
 * NEXORA LoRA layer — real, SFW community adapters (every URL points at a
 * publicly hosted .safetensors file) plus strict validation for custom URLs.
 *
 * Sources researched on GitHub / Hugging Face (2026-11):
 *   - SkylinkLabs/lora_flux      — Flux detail / realism / style adapters
 *   - Sakuya3rd/Collection       — SDXL Concept/Style (add-detail-xl)
 *   - hannabaker/sdxl            — SDXL styles (pixel-art-xl, papercut, kirigami…)
 * Training ecosystem (for docs / future self-serve training):
 *   - kohya-ss/sd-scripts, Akegarasu/lora-scripts (SD-Trainer), ostris/ai-toolkit,
 *     Nerogar/OneTrainer, kijai/musubi-tuner, cocktailpeanut/FluxGym
 */

export type LoraRef = {
  url: string;
  scale: number;
  name?: string;
};

export type LoraPreset = {
  id: string;
  name: string;
  base: "Flux" | "SDXL" | "Video";
  url: string;
  description: string;
  triggerWords?: string;
  defaultScale: number;
  source: string;
};

const HF_FLUX = "https://huggingface.co/SkylinkLabs/lora_flux/resolve/main";

export const LORA_PRESETS: LoraPreset[] = [
  {
    id: "add-more-details",
    name: "Add More Details",
    base: "Flux",
    url: `${HF_FLUX}/Add_More_details_Flux.safetensors`,
    description: "Detail enhancer — crisper textures and micro-detail without changing the composition.",
    triggerWords: "detailed",
    defaultScale: 0.7,
    source: "github.com/SkylinkLabs · huggingface.co/SkylinkLabs/lora_flux",
  },
  {
    id: "hyperrealism-flux",
    name: "Hyperrealism",
    base: "Flux",
    url: `${HF_FLUX}/hyperrealism_flux_1_0.safetensors`,
    description: "Pushes photographic realism — skin, fabric and surface detail at commercial quality.",
    defaultScale: 0.8,
    source: "huggingface.co/SkylinkLabs/lora_flux",
  },
  {
    id: "ultra-real-photo",
    name: "Ultra Real Photo",
    base: "Flux",
    url: `${HF_FLUX}/UltraRealPhoto.safetensors`,
    description: "Camera-faithful photo look — natural lens character and tonal response.",
    defaultScale: 0.8,
    source: "huggingface.co/SkylinkLabs/lora_flux",
  },
  {
    id: "flux-realism",
    name: "Flux Realism",
    base: "Flux",
    url: `${HF_FLUX}/flux_realism_lora.safetensors`,
    description: "Balanced realism adapter — a safe default for portraits and product shots.",
    defaultScale: 0.8,
    source: "huggingface.co/SkylinkLabs/lora_flux",
  },
  {
    id: "detailed-skin",
    name: "Detailed Skin Portraits",
    base: "Flux",
    url: `${HF_FLUX}/detailed_skin_portraits-000005.safetensors`,
    description: "Natural skin texture for close-up portrait work.",
    defaultScale: 0.6,
    source: "huggingface.co/SkylinkLabs/lora_flux",
  },
  {
    id: "studio-ghibli",
    name: "Studio Ghibli Style",
    base: "Flux",
    url: `${HF_FLUX}/Studio_Ghibli_Flux.safetensors`,
    description: "Painterly animation-film style — soft light, lush backgrounds.",
    triggerWords: "ghibli style",
    defaultScale: 0.8,
    source: "huggingface.co/SkylinkLabs/lora_flux",
  },
  {
    id: "flux-8-step",
    name: "FLUX 8-Step Accelerator",
    base: "Flux",
    url: `${HF_FLUX}/FLUX_8steps_Lora.safetensors`,
    description: "Few-step quality accelerator — faster generations that hold detail.",
    defaultScale: 0.9,
    source: "huggingface.co/SkylinkLabs/lora_flux",
  },
  {
    id: "add-detail-xl",
    name: "Add Detail XL",
    base: "SDXL",
    url: "https://huggingface.co/Sakuya3rd/Collection/resolve/main/Stable%20Diffusion%20XL/Lora/Concept/Style/add-detail-xl.safetensors",
    description: "The classic SDXL detail booster — sharper fine texture across the frame.",
    defaultScale: 1,
    source: "github.com/Sakuya3rd · huggingface.co/Sakuya3rd/Collection",
  },
  {
    id: "pixel-art-xl",
    name: "Pixel Art XL",
    base: "SDXL",
    url: "https://huggingface.co/hannabaker/sdxl/resolve/main/pixel-art-xl-v1.1.safetensors",
    description: "Crisp 2D pixel-art style for game assets and creative posters.",
    triggerWords: "pixel art",
    defaultScale: 1,
    source: "huggingface.co/hannabaker/sdxl",
  },
  {
    id: "papercut",
    name: "Papercut",
    base: "SDXL",
    url: "https://huggingface.co/hannabaker/sdxl/resolve/main/papercut.safetensors",
    description: "Layered papercraft art style — clean edges, crafted shadows.",
    triggerWords: "papercut style",
    defaultScale: 1,
    source: "huggingface.co/hannabaker/sdxl",
  },
  {
    id: "kirigami",
    name: "Kirigami",
    base: "SDXL",
    url: "https://huggingface.co/hannabaker/sdxl/resolve/main/KIRIGAMI.safetensors",
    description: "Intricate cut-paper dimensional style.",
    defaultScale: 1,
    source: "huggingface.co/hannabaker/sdxl",
  },
  {
    id: "detailed-eyes",
    name: "Detailed Eyes V3",
    base: "SDXL",
    url: "https://huggingface.co/hannabaker/sdxl/resolve/main/DetailedEyes_V3.safetensors",
    description: "Fine eye detail for portraits — subtle, keep the scale low.",
    defaultScale: 0.7,
    source: "huggingface.co/hannabaker/sdxl",
  },
];

export const MAX_LORAS = 2;

const ALLOWED_LORA_HOSTS = [
  "huggingface.co",
  "hf.co",
  "civitai.com",
  "civitai.green",
  "github.com",
  "raw.githubusercontent.com",
];

/**
 * Strict allowlist validation for user-supplied LoRA URLs: HTTPS only, known
 * hosts, .safetensors payloads (Civitai's download API excepted), clamped
 * scale, hard cap of two adapters per run.
 */
export function sanitizeLoraRefs(raw: unknown): LoraRef[] {
  if (!Array.isArray(raw)) return [];
  const out: LoraRef[] = [];
  for (const item of raw) {
    if (out.length >= MAX_LORAS) break;
    if (typeof item !== "object" || item === null) continue;
    const record = item as Record<string, unknown>;
    const urlText = typeof record.url === "string" ? record.url : "";
    let parsed: URL;
    try {
      parsed = new URL(urlText);
    } catch {
      continue;
    }
    if (parsed.protocol !== "https:") continue;
    const host = parsed.hostname.toLowerCase();
    const hostOk = ALLOWED_LORA_HOSTS.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
    if (!hostOk) continue;
    const looksLikeWeights = /\.safetensors$/i.test(parsed.pathname) || host.endsWith("civitai.com") || host.endsWith("civitai.green");
    if (!looksLikeWeights) continue;
    const rawScale = Number(record.scale);
    const scale = Number.isFinite(rawScale) ? Math.min(2, Math.max(0, rawScale)) : 1;
    const name = typeof record.name === "string" && record.name.length <= 60 ? record.name : undefined;
    out.push({ url: parsed.toString(), scale, ...(name ? { name } : {}) });
  }
  return out;
}
