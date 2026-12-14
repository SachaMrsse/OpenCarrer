import Anthropic from "@anthropic-ai/sdk";
import type { AIProvider } from "../interfaces/provider";

export const anthropicProvider: AIProvider = {
  id: "anthropic",
  name: "Anthropic (Claude)",
  capabilities: { tools: true, vision: true, streaming: true },
  defaultModel: "claude-opus-5-5",

  async listModels(apiKey) {
    const client = new Anthropic({ apiKey, timeout: 15_000, maxRetries: 0 });
    const page = await client.models.list({ limit: 50 });
    return page.data.map((m) => ({
      id: m.id,
      label: m.display_name,
      contextWindow: (m as { max_input_tokens?: number }).max_input_tokens,
    }));
  },

  async chat(apiKey, req) {
    const client = new Anthropic({ apiKey });
    const message = await client.messages.create(
      {
        model: req.model ?? this.defaultModel,
        max_tokens: req.maxTokens ?? 16000,
        thinking: { type: "adaptive" },
        system: req.system,
        messages: req.messages,
      },
      { signal: req.signal },
    );
    if (message.stop_reason === "refusal") {
      throw new Error("Claude declined this request.");
    }
    const text = message.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n");
    return {
      text,
      model: message.model,
      usage: {
        inputTokens: message.usage.input_tokens,
        outputTokens: message.usage.output_tokens,
      },
    };
  },
};
