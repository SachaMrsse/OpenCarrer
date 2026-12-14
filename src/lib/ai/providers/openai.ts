// OpenAI via its REST API (no SDK dependency). Also works with any
// OpenAI-compatible server (Ollama, vLLM, LM Studio) by changing baseUrl.
import type { AIProvider } from "../interfaces/provider";

export function createOpenAICompatibleProvider(opts: {
  id: string;
  name: string;
  baseUrl: string;
  defaultModel: string;
}): AIProvider {
  const headers = (apiKey: string) => ({
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  });
  return {
    id: opts.id,
    name: opts.name,
    capabilities: { tools: true, vision: false, streaming: true },
    defaultModel: opts.defaultModel,

    async listModels(apiKey) {
      const res = await fetch(`${opts.baseUrl}/models`, {
        headers: headers(apiKey),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status });
      const json = (await res.json()) as { data: { id: string }[] };
      return json.data.map((m) => ({ id: m.id, label: m.id }));
    },

    async chat(apiKey, req) {
      const messages = req.system ? [{ role: "system", content: req.system }, ...req.messages] : req.messages;
      const res = await fetch(`${opts.baseUrl}/chat/completions`, {
        method: "POST",
        headers: headers(apiKey),
        body: JSON.stringify({ model: req.model ?? opts.defaultModel, messages }),
        signal: req.signal,
      });
      if (!res.ok) throw new Error(`${opts.name}: HTTP ${res.status}`);
      const json = (await res.json()) as {
        model: string;
        choices: { message: { content: string } }[];
        usage?: { prompt_tokens: number; completion_tokens: number };
      };
      return {
        text: json.choices[0]?.message.content ?? "",
        model: json.model,
        usage: json.usage && {
          inputTokens: json.usage.prompt_tokens,
          outputTokens: json.usage.completion_tokens,
        },
      };
    },
  };
}

export const openaiProvider = createOpenAICompatibleProvider({
  id: "openai",
  name: "OpenAI",
  baseUrl: "https://api.openai.com/v1",
  defaultModel: "gpt-5",
});

// Google Gemini through its OpenAI-compatible endpoint (same request format).
export const geminiProvider = createOpenAICompatibleProvider({
  id: "gemini",
  name: "Google Gemini",
  baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
  defaultModel: "gemini-3.8-flash",
});
