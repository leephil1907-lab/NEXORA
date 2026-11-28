# NEXORA — Creative Image & Video Studio

NEXORA is a creative studio with a hosted AI assistant, prompt enhancement, private Supabase storage, persistent job history, and account-scoped credit reservations/refunds. Grok 4.7 via the World3 OpenAI Responses API is the primary hosted reasoning/chat provider. Text reasoning and media rendering are separate capabilities; image/video tools require their own compatible media inference endpoint.

## Primary AI provider

Set these server-side environment variables:

- `NEXORA_GROK_API_KEY` — bearer token for the World3 router (never expose it to browser code).
- `NEXORA_GROK_BASE_URL` — defaults to `https://router-link.world3.ai/api/v1`.
- `NEXORA_GROK_MODEL` — defaults to `grok-4.7`.
- `NEXORA_GROK_REASONING_EFFORT` — defaults to `high`.

The app sends requests to the Responses API at `/responses`. Gemini is not used by the chat or prompt-assistant chain. Optional Omega and Venice fallbacks are used only when their credentials are configured.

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
| /chat | Hosted creative assistant with Grok 4.7 as primary |
| /workflows | Guided image, video, character and reference workflows |
| /tasks | Generation history, results, favorites and saved assets |
| /credits | Credit balance and configured generation rates |
| /api-access | Personal API key management |
| /profile | Account and usage summary |
| /studio/admin | Admin-only credit adjustments |
| /legal/terms, /legal/privacy | Legal pages |

## Runtime configuration

See `.env.example` for the complete environment variable list. Provider credentials must be configured in the hosting environment, not committed to Git. The media generation adapters remain separate from the Grok text/reasoning integration; do not expose a media model in the catalog until its real inference endpoint is configured and tested.
