import type { ChatMessage } from "@/lib/chat/chain";

const DEFAULT_BASE = "https://router-link.world3.ai/api/v1";
export function qwenChatConfigured() {
  return Boolean(process.env.NEXORA_QWEN_API_KEY || process.env.NEXORA_GROK_API_KEY);
}
export async function qwenResponsesComplete(messages: ChatMessage[], options: { maxTokens: number; temperature: number }): Promise<string> {
  const apiKey = process.env.NEXORA_QWEN_API_KEY || process.env.NEXORA_GROK_API_KEY;
  if (!apiKey) throw new Error("Qwen is not configured.");
  const base = (process.env.NEXORA_QWEN_BASE_URL || process.env.NEXORA_GROK_BASE_URL || DEFAULT_BASE).replace(/\/$/, "");
  const response = await fetch(`${base}/responses`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: process.env.NEXORA_QWEN_MODEL || "qwen4-max",
      input: messages.map((message) => ({ role: message.role, content: [{ type: "input_text", text: message.content }] })),
      max_output_tokens: options.maxTokens,
      temperature: options.temperature,
      reasoning: { effort: process.env.NEXORA_QWEN_REASONING_EFFORT || "high" },
    }),
    signal: AbortSignal.timeout(90_000),
  });
  const raw = await response.text();
  let data: { output_text?: string; output?: { type?: string; content?: { type?: string; text?: string }[] }[]; error?: { message?: string } | string };
  try { data = JSON.parse(raw); } catch { throw new Error(`Qwen router returned invalid JSON (HTTP ${response.status}).`); }
  if (!response.ok) {
    const detail = typeof data.error === "string" ? data.error : data.error?.message;
    throw new Error(`Qwen router request failed (HTTP ${response.status}): ${detail || response.statusText}`);
  }
  const output = data.output_text || data.output?.filter((item) => item.type === "message").flatMap((item) => item.content || []).filter((part) => part.type === "output_text").map((part) => part.text || "").join("");
  if (!output?.trim()) throw new Error("Qwen router returned no text output.");
  return output.trim();
}
