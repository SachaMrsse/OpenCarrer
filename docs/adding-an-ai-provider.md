# How to add a new AI provider

1. Create `src/lib/ai/providers/<name>.ts` that exports an object implementing `AIProvider`
   (`src/lib/ai/interfaces/provider.ts`): `listModels`, `chat`, and honest `capabilities`.
   For an OpenAI-compatible server (Ollama, vLLM, LM Studio), reuse `createOpenAICompatibleProvider`:
   ```ts
   export const ollamaProvider = createOpenAICompatibleProvider({
     id: "ollama",
     name: "Ollama",
     baseUrl: "http://127.0.0.1:11434/v1",
     defaultModel: "llama3.3",
   });
   ```
2. Register it in `src/lib/ai/registry.ts`.
3. Add an entry in `src/lib/integrations/registry.ts` (name, env var, setup steps, `verify`) so it appears in
   Settings > Integrations with its status.
4. Document the env var in `.env.example`.

No other file needs to change.
