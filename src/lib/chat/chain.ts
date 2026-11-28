/**
 * Hosted chat engine. Grok 4.7 is primary; optional Omega and Venice fallbacks
 * are used only when configured. Gemini is intentionally excluded from chat.
 */
import { grokConfigured, grokResponsesComplete } from "@/lib/providers/grok";\nimport { qwenChatConfigured, qwenResponsesComplete } from "@/lib/providers/qwen-chat";
import { omegaChatComplete, omegaConfigured } from "@/lib/providers/omega";

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };
export type ChainVia = "grok" | "qwen" | "omega" | "venice";
export type ChainResult = { text: string; via: ChainVia; detail: string; tried: string[] };

export class ChatUnavailableError extends Error {
  readonly code = "CHAT_NOT_CONFIGURED" as const;
  constructor(message: string) {
    super(message);
    this.name = "ChatUnavailableError";
  }
}

async function chatViaVenice(messages: ChatMessage[], maxTokens: number, temperature: number): Promise<string> {
  const key = process.env.VENICE_API_KEY;
  if (!key) throw new Error("Venice is not configured.");
  const base = (process.env.VENICE_BASE_URL || "https://api.venice.ai/api/v1").replace(/\/$/, "");
  const response = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model: process.env.VENICE_MODEL || "venice-uncensored",
      messages,
      stream: false,
      max_tokens: maxTokens,
      temperature,
    }),
    signal: AbortSignal.timeout(60_000),
  });
  const raw = await response.text();
  let data: { choices?: { message?: { content?: string } }[] };
  try { data = JSON.parse(raw); }
  catch { throw new Error(`Venice returned an unexpected response (HTTP ${response.status}).`); }
  if (!response.ok) throw new Error(`Venice request failed (HTTP ${response.status}).`);
  const output = data.choices?.[0]?.message?.content;
  if (typeof output !== "string" || !output.trim()) throw new Error("Venice returned no text.");
  return output.trim();
}

export async function chatWithChain(opts: {
  userId: string;
  messages: ChatMessage[];
  maxTokens?: number;
  temperature?: number;
}): Promise<ChainResult> {
  void opts.userId;
  const maxTokens = Math.min(Math.max(opts.maxTokens ?? 1024, 16), 4096);
  const temperature = Math.min(Math.max(opts.temperature ?? 0.7, 0), 2);
  const tried: string[] = [];
  const failures: string[] = [];

  if (grokConfigured()) {
    tried.push("grok");
    try {
      const text = await grokResponsesComplete(opts.messages, { maxTokens, temperature });
      return { text, via: "grok", detail: "Grok 4.7 via World3 Responses API", tried };
    } catch (error) {
      failures.push(`Grok 4.7: ${error instanceof Error ? error.message : "request failed"}`);
    }
  }

  if (qwenChatConfigured()) {
    tried.push("qwen");
    try {
      const text = await qwenResponsesComplete(opts.messages, { maxTokens, temperature });
      return { text, via: "qwen", detail: "Qwen4-Max via World3 Responses API", tried };
    } catch (error) {
      failures.push(`Qwen4-Max: ${error instanceof Error ? error.message : "request failed"}`);
    }
  }

  if (omegaConfigured()) {
    tried.push("omega");
    try {
      const text = await omegaChatComplete(opts.messages, { maxTokens, temperature });
      return { text, via: "omega", detail: "Omega AI hosted fallback", tried };
    } catch (error) {
      failures.push(`Omega AI: ${error instanceof Error ? error.message : "request failed"}`);
    }
  }

  if (process.env.VENICE_API_KEY) {
    tried.push("venice");
    try {
      const text = await chatViaVenice(opts.messages, maxTokens, temperature);
      return { text, via: "venice", detail: "Venice.ai hosted fallback", tried };
    } catch (error) {
      failures.push(`Venice: ${error instanceof Error ? error.message : "request failed"}`);
    }
  }

  if (failures.length) {
    throw new ChatUnavailableError(`All configured hosted chat providers failed. ${failures.join(" · ")}`);
  }
  throw new ChatUnavailableError(
    "NEXORA chat is not connected. Set NEXORA_GROK_API_KEY in the server environment to enable Grok 4.7."
  );
}
