import type { ChatMessage } from "@/lib/chat/chain";

const DEFAULT_BASE_URL = "https://router-link.world3.ai/api/v1";

function configuration() {
  const apiKey = process.env.NEXORA_GROK_API_KEY;
  const baseUrl = (process.env.NEXORA_GROK_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, "");
  const model = process.env.NEXORA_GROK_MODEL || "grok-4.7";
  return { apiKey, baseUrl, model };
}

export function grokConfigured(): boolean {
  return Boolean(configuration().apiKey);
}

/** OpenAI Responses API adapter for Grok 4.7 through the configured router. */
export async function grokResponsesComplete(
  messages: ChatMessage[],
  options: { maxTokens: number; temperature: number }
): Promise<string> {
  const { apiKey, baseUrl, model } = configuration();
  if (!apiKey) throw new Error("Grok is not configured. Set NEXORA_GROK_API_KEY on the server.");

  const response = await fetch(`${baseUrl}/responses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      input: messages.map((message) => ({
        role: message.role,
        content: [{ type: "input_text", text: message.content }],
      })),
      max_output_tokens: options.maxTokens,
      temperature: options.temperature,
      reasoning: { effort: process.env.NEXORA_GROK_REASONING_EFFORT || "high" },
    }),
    signal: AbortSignal.timeout(90_000),
  });

  const raw = await response.text();
  let data: {
    output_text?: string;
    output?: { type?: string; content?: { type?: string; text?: string }[] }[];
    error?: { message?: string } | string;
  };
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error(`Grok router returned an unexpected response (HTTP ${response.status}).`);
  }

  if (!response.ok) {
    const detail = typeof data.error === "string" ? data.error : data.error?.message;
    throw new Error(`Grok router request failed (HTTP ${response.status}): ${detail || response.statusText}`);
  }

  const output = data.output_text || data.output
    ?.filter((item) => item.type === "message")
    .flatMap((item) => item.content || [])
    .filter((part) => part.type === "output_text")
    .map((part) => part.text || "")
    .join("");

  if (!output?.trim()) throw new Error("Grok router returned no text output.");
  return output.trim();
}
