/**
 * Per-tool prompt examples — click-to-fill cards under the prompt field,
 * mirroring the reference tools' "Prompt Example" rows. Real prompts only.
 */

export const PROMPT_EXAMPLES: Record<string, string[]> = {
  "text-to-image": [
    "A cinematic editorial portrait at golden hour, soft directional light, 85mm lens, rich natural texture.",
    "A minimal product shot on obsidian glass, single hard key light, controlled reflections, commercial macro.",
    "An isometric cutaway of a futuristic city block at dusk, warm windows, precise architectural detail.",
  ],
  "image-editor": [
    "Replace the background with a sunlit garden. Keep the subject unchanged.",
    "Use soft natural window light and warm colors, preserving the composition.",
    "Place the product on a clean studio surface with subtle shadows.",
  ],
  "pose-generator": [
    "A confident standing contrapposto pose, arms relaxed, three-quarter view, full body in frame.",
    "A dynamic running pose mid-stride, dramatic side lighting, clean silhouette.",
    "A seated reading pose by a window, relaxed shoulders, natural proportions.",
  ],
  "text-to-video": [
    "A slow aerial push over a rain-soaked neon city at blue hour, reflections on wet asphalt, volumetric fog.",
    "A product orbit on black glass with a soft light sweep, shallow depth of field, cinematic pacing.",
    "Wind moving through a field of wheat at golden hour, long shadows, warm film grade.",
  ],
  "image-to-video": [
    "Add gentle wind motion in the hair and fabric, keep the camera static.",
    "Slow dolly-in with subtle parallax, lighting and subject unchanged.",
    "Animate the water and reflections with soft ripples, same framing and mood.",
  ],
  "video-studio": [
    "A cinematic product reveal: slow orbit, dramatic light sweep, shallow depth of field, 10 seconds.",
    "A travel montage feel — wide establishing shot, natural motion, warm consistent grade.",
    "A studio fashion loop: confident pacing, fabric movement, clean seamless backdrop.",
  ],
  "video-audio-studio": [
    "A cozy café scene in the rain, ambient chatter and soft jazz, slow dolly-in.",
    "A futuristic street market at night, crowd ambience and synth undertones, tracking shot.",
    "Ocean cliffs at dawn with waves and gulls, calm cinematic tone, native sound design.",
  ],
  "video-extension": [
    "Continue the motion naturally for five more seconds, same pacing and lighting.",
    "Extend the scene with a slow pan to the right, consistent grade and atmosphere.",
    "Keep the subject's motion going and fade gently to a stop at the end.",
  ],
};
