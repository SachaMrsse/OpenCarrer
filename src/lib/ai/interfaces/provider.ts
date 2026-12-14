// Provider-independent contract for text generation. Each provider declares its
// own capabilities: never assume every model supports tools, vision, etc.
export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  model?: string;
  system?: string;
  messages: ChatMessage[];
  maxTokens?: number;
  signal?: AbortSignal;
}

export interface ChatResult {
  text: string;
  model: string;
  usage?: { inputTokens: number; outputTokens: number };
}

export interface ModelInfo {
  id: string;
  label: string;
  contextWindow?: number;
}

export interface ProviderCapabilities {
  tools: boolean;
  vision: boolean;
  streaming: boolean;
}

export interface AIProvider {
  id: string;
  name: string;
  capabilities: ProviderCapabilities;
  defaultModel: string;
  listModels(apiKey: string): Promise<ModelInfo[]>;
  chat(apiKey: string, req: ChatRequest): Promise<ChatResult>;
}
