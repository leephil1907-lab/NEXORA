/**
 * NEXORA template gallery — real prompt presets (no person-based content,
 * no real-person templates). Every template opens a real tool pre-filled
 * with its prompt via the engine's ?prompt= flow.
 */

export type TemplateCategory =
  | "Cinematic"
  | "Fashion"
  | "Glamour"
  | "Romance"
  | "Fitness"
  | "Fantasy"
  | "Product"
  | "Portrait"
  | "Landscape"
  | "Anime"
  | "Editorial";

export type TemplatePreset = {
  id: string;
  name: string;
  category: TemplateCategory;
  kind: "image" | "video";
  /** Tool slug this preset opens. */
  tool: string;
  prompt: string;
  badge?: "New" | "Hot" | "Pro";
};

export const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  "Cinematic",
  "Fashion",
  "Glamour",
  "Romance",
  "Fitness",
  "Fantasy",
  "Product",
  "Portrait",
  "Landscape",
  "Anime",
  "Editorial",
];

export const TEMPLATES: TemplatePreset[] = [
  {
    id: "neon-rain-alley",
    name: "Neon Rain Alley",
    category: "Cinematic",
    kind: "video",
    tool: "text-to-video",
    prompt:
      "A cinematic tracking shot through a neon-lit rain alley at night, reflections on wet asphalt, anamorphic lens flare, teal and orange grade, subtle film grain, slow dolly-in",
    badge: "Hot",
  },
  {
    id: "rain-cafe-ambience",
    name: "Rain Café Ambience",
    category: "Cinematic",
    kind: "video",
    tool: "video-audio-studio",
    prompt:
      "A cozy café interior on a rainy afternoon, soft jazz and quiet conversation, rain against the windows, slow dolly-in, warm natural light",
    badge: "New",
  },
  {
    id: "golden-hour-desert",
    name: "Golden Hour Desert",
    category: "Cinematic",
    kind: "video",
    tool: "image-to-video",
    prompt:
      "Slow aerial drift over warm desert dunes at golden hour, long shadows, heat haze, cinematic 35mm film look, gentle wind motion in the sand",
  },
  {
    id: "rooftop-skyline",
    name: "Rooftop Skyline",
    category: "Cinematic",
    kind: "image",
    tool: "text-to-image",
    prompt:
      "Cinematic rooftop scene above a glittering city skyline at blue hour, dramatic clouds, wide establishing shot, moody atmosphere, shot on ARRI Alexa",
  },
  {
    id: "editorial-color-block",
    name: "Editorial Color Block",
    category: "Fashion",
    kind: "image",
    tool: "text-to-image",
    prompt:
      "High-fashion editorial portrait, bold color-blocking studio backdrop, sharp tailoring details, crisp strobe lighting, magazine cover framing, ultra-detailed fabric texture",
    badge: "New",
  },
  {
    id: "runway-motion",
    name: "Runway Motion",
    category: "Fashion",
    kind: "video",
    tool: "image-to-video",
    prompt:
      "Fashion runway walk in slow motion, dynamic rim lighting, fabric movement, audience bokeh, confident pacing, synchronized ambient sound design",
    badge: "Pro",
  },
  {
    id: "street-style",
    name: "Street Style Snap",
    category: "Fashion",
    kind: "image",
    tool: "image-editor",
    prompt:
      "Restyle this photo into a street-style fashion shot: urban backdrop, natural daylight, candid energy, sharp outfit detail, editorial color grade",
  },
  {
    id: "golden-glamour",
    name: "Golden Glamour",
    category: "Glamour",
    kind: "image",
    tool: "text-to-image",
    prompt:
      "Golden hour glamour portrait, warm rim light, elegant styling, soft bokeh cityscape background, refined makeup detail, luxury magazine aesthetic",
  },
  {
    id: "velvet-studio",
    name: "Velvet Studio",
    category: "Glamour",
    kind: "image",
    tool: "text-to-image",
    prompt:
      "Studio glamour portrait against deep velvet backdrop, sculpted key light with gentle falloff, jewelry sparkle highlights, timeless Hollywood lighting",
  },
  {
    id: "pier-sunset",
    name: "Pier at Sunset",
    category: "Romance",
    kind: "video",
    tool: "image-to-video",
    prompt:
      "Couple silhouette walking on a sunset pier, warm atmospheric haze, gentle wave motion, soft light bloom, romantic film still brought to life",
  },
  {
    id: "candlelit-dinner",
    name: "Candlelit Dinner",
    category: "Romance",
    kind: "image",
    tool: "text-to-image",
    prompt:
      "Romantic candlelit dinner scene for two, warm intimate lighting, elegant table setting, shallow depth of field, cinematic warmth",
  },
  {
    id: "rainy-window",
    name: "Rainy Window Letters",
    category: "Romance",
    kind: "video",
    tool: "text-to-video",
    prompt:
      "Raindrops sliding down a window at dusk, warm room light glowing behind, slow melancholic mood, poetic atmosphere, soft piano-matched pacing",
  },
  {
    id: "gym-hero",
    name: "Gym Hero Shot",
    category: "Fitness",
    kind: "image",
    tool: "text-to-image",
    prompt:
      "Dynamic athlete mid-motion, dramatic backlight, chalk dust in the air, high contrast sports campaign look, powerful composition, sharp muscle detail",
    badge: "Hot",
  },
  {
    id: "sprint-slowmo",
    name: "Sprint Slow-Mo",
    category: "Fitness",
    kind: "video",
    tool: "image-to-video",
    prompt:
      "Slow-motion sprint start, dramatic side lighting, dust kick-up, powerful athletic motion, sports commercial energy, crisp motion blur on limbs",
  },
  {
    id: "forest-spirit",
    name: "Forest Spirit",
    category: "Fantasy",
    kind: "image",
    tool: "text-to-image",
    prompt:
      "Ethereal forest spirit character, volumetric light shafts through ancient trees, intricate fantasy concept art, glowing particles, painterly detail",
  },
  {
    id: "dragon-ridge",
    name: "Dragon Ridge",
    category: "Fantasy",
    kind: "video",
    tool: "text-to-video",
    prompt:
      "Epic fantasy mountain ridge with a dragon silhouette gliding through storm clouds, lightning flashes, cinematic wide shot, VFX-grade atmosphere",
  },
  {
    id: "luxury-watch",
    name: "Luxury Watch Macro",
    category: "Product",
    kind: "image",
    tool: "text-to-image",
    prompt:
      "Luxury watch on obsidian surface, precision studio lighting, controlled reflections, commercial macro photography, ultra-sharp dial detail",
  },
  {
    id: "sneaker-launch",
    name: "Sneaker Launch",
    category: "Product",
    kind: "video",
    tool: "image-to-video",
    prompt:
      "Product launch video for a futuristic sneaker, floating rotation, gradient studio backdrop, punchy light streaks, synchronized beat-driven sound design",
    badge: "New",
  },
  {
    id: "studio-portrait",
    name: "Studio Portrait",
    category: "Portrait",
    kind: "image",
    tool: "text-to-image",
    prompt: "A refined studio portrait with natural skin texture, soft directional key light, subtle background separation, confident expression and premium editorial retouching.",
  },
  {
    id: "coastal-landscape",
    name: "Coastal Dusk",
    category: "Landscape",
    kind: "image",
    tool: "text-to-image",
    prompt: "A cinematic coastal landscape at blue hour, layered distant cliffs, reflective water, delicate atmospheric haze and a restrained cool color grade.",
  },
  {
    id: "anime-key-visual",
    name: "Anime Key Visual",
    category: "Anime",
    kind: "image",
    tool: "text-to-image",
    prompt: "A polished original anime key visual with expressive character design, dynamic composition, detailed environment, clean linework and cinematic light.",
  },
  {
    id: "editorial-cover",
    name: "Editorial Cover",
    category: "Editorial",
    kind: "image",
    tool: "text-to-image",
    prompt: "A high-end editorial cover concept with a strong central subject, sculptural lighting, sophisticated color blocking, deliberate negative space and luxury magazine art direction.",
  },
  {
    id: "skincare-bloom",
    name: "Skincare Bloom",
    category: "Product",
    kind: "image",
    tool: "text-to-image",
    prompt:
      "Fresh skincare product surrounded by water splashes and flower petals, clean bright studio lighting, commercial freshness aesthetic, crisp droplets",
  },
  {
    id: "night-drive-reflections",
    name: "Night Drive Reflections",
    category: "Cinematic",
    kind: "video",
    tool: "text-to-video",
    prompt:
      "Slow tracking shot alongside a car at night, wet road mirroring neon signage, light streaks across the bodywork, shallow depth of field, moody teal and amber grade",
  },
  {
    id: "market-at-midnight",
    name: "Market at Midnight",
    category: "Cinematic",
    kind: "video",
    tool: "video-audio-studio",
    prompt:
      "A neon night market in the rain, sizzling food stalls, overlapping voices and distant traffic, handheld tracking shot, warm string lights against cool shadows",
    badge: "New",
  },
  {
    id: "coastal-dawn-soundscape",
    name: "Coastal Dawn Soundscape",
    category: "Landscape",
    kind: "video",
    tool: "video-audio-studio",
    prompt:
      "Ocean cliffs at first light with rolling waves, gulls and a soft wind bed, gentle camera drift, natural sound design matched to the motion",
    badge: "New",
  },
  {
    id: "alpine-sunrise",
    name: "Alpine Sunrise",
    category: "Landscape",
    kind: "image",
    tool: "text-to-image",
    prompt:
      "Layered alpine ridges at sunrise, low mist in the valleys, warm rim light on the peaks, long lens compression, restrained natural color grade",
  },
  {
    id: "frozen-lake-stillness",
    name: "Frozen Lake Stillness",
    category: "Landscape",
    kind: "image",
    tool: "text-to-image",
    prompt:
      "A frozen lake with cracked ice patterns in the foreground, distant pine treeline, flat overcast light, muted cyan palette, ultra-clean detail",
  },
  {
    id: "neon-mecha-pilot",
    name: "Neon Mecha Pilot",
    category: "Anime",
    kind: "image",
    tool: "text-to-image",
    prompt:
      "Original anime key visual of a mecha pilot in a hangar, volumetric floodlights, reflective floor, detailed mechanical panels, dramatic low angle",
  },
  {
    id: "monochrome-tailoring",
    name: "Monochrome Tailoring",
    category: "Editorial",
    kind: "image",
    tool: "text-to-image",
    prompt:
      "Black and white editorial fashion portrait, sculptural tailoring, hard single-source light casting precise shadows, seamless studio sweep, fine fabric grain",
  },
  {
    id: "perfume-light-study",
    name: "Perfume Light Study",
    category: "Product",
    kind: "image",
    tool: "text-to-image",
    prompt:
      "Luxury perfume bottle on polished stone, caustic light patterns through glass, deep shadow falloff, controlled specular highlights, premium campaign framing",
  },
  {
    id: "floating-library",
    name: "The Floating Library",
    category: "Fantasy",
    kind: "image",
    tool: "text-to-image",
    prompt:
      "A vast library floating above clouds, suspended walkways and hanging books, shafts of volumetric light, intricate architectural detail, painterly concept art",
  },
  {
    id: "knitwear-studio",
    name: "Knitwear Studio",
    category: "Fashion",
    kind: "image",
    tool: "text-to-image",
    prompt:
      "Studio fashion story focused on oversized knitwear, soft diffused key light, visible yarn texture, neutral backdrop, calm editorial styling",
  },
  {
    id: "emerald-evening",
    name: "Emerald Evening",
    category: "Glamour",
    kind: "image",
    tool: "text-to-image",
    prompt:
      "Evening glamour portrait with emerald satin and fine jewelry, low-key lighting with a soft beauty key, deep shadows, elegant composed expression",
  },
  {
    id: "trail-runner-dawn",
    name: "Trail Runner at Dawn",
    category: "Fitness",
    kind: "video",
    tool: "image-to-video",
    prompt:
      "Trail runner moving through morning mist, natural stride, low sun flare through trees, handheld follow motion, crisp fabric and dust detail",
  },
];

/**
 * Generated sample previews shipped in public/templates. One per preset, so a
 * template never shows the same picture as its neighbour in the gallery.
 */
export const TEMPLATE_PREVIEWS: Record<string, string> = {
  "neon-rain-alley": "/templates/neon-rain-alley.jpg",
  "rain-cafe-ambience": "/templates/rain-cafe-ambience.jpg",
  "golden-hour-desert": "/templates/golden-hour-desert.jpg",
  "rooftop-skyline": "/templates/rooftop-skyline.jpg",
  "editorial-color-block": "/templates/editorial-color-block.jpg",
  "runway-motion": "/templates/runway-motion.jpg",
  "street-style": "/templates/street-style.jpg",
  "golden-glamour": "/templates/golden-glamour.jpg",
  "velvet-studio": "/templates/velvet-studio.jpg",
  "pier-sunset": "/templates/pier-sunset.jpg",
  "candlelit-dinner": "/templates/candlelit-dinner.jpg",
  "rainy-window": "/templates/rainy-window.jpg",
  "gym-hero": "/templates/gym-hero.jpg",
  "sprint-slowmo": "/templates/sprint-slowmo.jpg",
  "forest-spirit": "/templates/forest-spirit.jpg",
  "dragon-ridge": "/templates/dragon-ridge.jpg",
  "luxury-watch": "/templates/luxury-watch.jpg",
  "sneaker-launch": "/templates/sneaker-launch.jpg",
  "studio-portrait": "/templates/studio-portrait.jpg",
  "coastal-landscape": "/templates/coastal-landscape.jpg",
  "anime-key-visual": "/templates/anime-key-visual.jpg",
  "editorial-cover": "/templates/editorial-cover.jpg",
  "skincare-bloom": "/templates/skincare-bloom.jpg",
  "night-drive-reflections": "/templates/night-drive-reflections.jpg",
  "market-at-midnight": "/templates/market-at-midnight.jpg",
  "coastal-dawn-soundscape": "/templates/coastal-dawn-soundscape.jpg",
  "alpine-sunrise": "/templates/alpine-sunrise.jpg",
  "frozen-lake-stillness": "/templates/frozen-lake-stillness.jpg",
  "neon-mecha-pilot": "/templates/neon-mecha-pilot.jpg",
  "monochrome-tailoring": "/templates/monochrome-tailoring.jpg",
  "perfume-light-study": "/templates/perfume-light-study.jpg",
  "floating-library": "/templates/floating-library.jpg",
  "knitwear-studio": "/templates/knitwear-studio.jpg",
  "emerald-evening": "/templates/emerald-evening.jpg",
  "trail-runner-dawn": "/templates/trail-runner-dawn.jpg",
};

export function templatePreview(template: TemplatePreset): string | undefined {
  return TEMPLATE_PREVIEWS[template.id];
}

export function getTemplate(id: string): TemplatePreset | undefined {
  return TEMPLATES.find((template) => template.id === id);
}

export function templatesByCategory(): { category: TemplateCategory; templates: TemplatePreset[] }[] {
  return TEMPLATE_CATEGORIES.map((category) => ({
    category,
    templates: TEMPLATES.filter((template) => template.category === category),
  }));
}
