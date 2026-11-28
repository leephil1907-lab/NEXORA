# NEXORA — Creative Image & Video Studio

NEXORA is a creative studio with hosted reasoning, image/video generation, private Supabase storage, persistent job history, and account-scoped credit reservations/refunds.

## AI provider architecture

### Reasoning and prompt intelligence — World3 RouterLink
- Primary: Grok 4.7 through the OpenAI Responses API.
- Secondary: Qwen4-Max through the same Responses API.
- Optional fallbacks: Omega and Venice, only when configured.
- Gemini is not part of the assistant or prompt-enhancement chain.

Environment:
- `NEXORA_GROK_API_KEY`
- `NEXORA_GROK_BASE_URL=https://router-link.world3.ai/api/v1`
- `NEXORA_GROK_MODEL=grok-4.7`
- `NEXORA_QWEN_API_KEY` (optional; defaults to the Grok RouterLink key)
- `NEXORA_QWEN_BASE_URL=https://router-link.world3.ai/api/v1`
- `NEXORA_QWEN_MODEL=qwen4-max`

**RouterLink model availability:** the Qwen4-Max identifier is configurable as requested, but the published RouterLink quick-start model list does not currently establish that exact model ID. Confirm it is enabled in the account's live model catalog before expecting the Qwen fallback to succeed.

## Media inference — QwenCloud / DashScope

Media APIs are separate from World3's `/responses` endpoint and use a region-matched QwenCloud/DashScope API key.

### Images — Qwen Image 3.0 Pro
- Text-to-image uses the documented asynchronous image-generation task API.
- NEXORA polls the task endpoint and then stores the returned media in the user's private Supabase bucket.
- Reference-image editing uses the documented OpenAI Images-compatible generation endpoint.
- Configure `DASHSCOPE_API_KEY` or `NEXORA_QWEN_IMAGE_API_KEY`.
- Default region: Singapore (`ap-southeast-1`). Keys and endpoints must belong to the same region.

### Video — Wan 3.0
- Text-to-video and first/last-frame image-to-video.
- Asynchronous task submission and status polling.
- Supports 2–30 second output, 480P/720P/1080P, supported aspect ratios, and optional native audio.
- Configure `DASHSCOPE_API_KEY` or `NEXORA_WAN_API_KEY`.
- Default region: Singapore (`ap-southeast-1`) keys and endpoints must belong to the same region.

## Supabase and credits

The integration retains the existing Supabase authentication, profile/age assurance, private `lumi-assets` storage, generation rows, account-scoped history, atomic `reserve_generation_credits` RPC, and refund RPC. Provider tasks are persisted against the existing generation record; media is downloaded into private storage after successful completion. The existing credit rates remain unchanged.

## Required Render environment

Set server-side secrets:
- `NEXORA_GROK_API_KEY`
- `NEXORA_QWEN_API_KEY` (optional; same RouterLink key can be reused)
- `DASHSCOPE_API_KEY` (or separate Qwen Image and Wan keys)
- Existing Supabase variables

The API keys must never be exposed in browser code or committed to Git. See `.env.example` and `render.yaml`.

## Product areas

| Route | Purpose |
| --- | --- |
| / | Creative studio dashboard and tool discovery |
| /tools | Searchable library of dedicated creative tools |
| /tools/[slug] | Focused workflow for one image or video tool |
| /studio | General creation workspace |
| /templates | Searchable prompt presets that open real tools |
| /cases | Reusable creative briefs and saved prompts |
| /characters | Private fictional character profiles and reference images |
| /chat | Hosted creative assistant |
| /workflows | Guided image, video, character and reference workflows |
| /tasks | Generation history, results, favorites and saved assets |
| /credits | Credit balance and configured generation rates |
| /api-access | Personal API key management |
| /profile | Account and usage summary |
| /studio/admin | Admin-only credit adjustments |
| /legal/terms, /legal/privacy | Legal pages |

## Official API references

- [World3 RouterLink quick start](https://docs.world3.ai/world3/how-to-guides/routerlink/quick-start-guide)
- [Qwen Image 3.0 Pro async generation](https://docs.qwencloud.com/api-reference/image-generation/qwen-text-to-image-30-async)
- [Qwen Image result polling](https://docs.qwencloud.com/api-reference/image-generation/qwen-text-to-image-task-query)
- [Wan 3.0 video generation](https://docs.qwencloud.com/developer-guides/video-generation/wan30-video)

## Verification status

Provider adapters follow the official documented request shapes. A live request still requires active RouterLink and QwenCloud credentials, enabled model access, and sufficient provider balance. Run `npm run typecheck` and `npm run build` before production rollout, then test one image and one video generation end-to-end with a test account.
