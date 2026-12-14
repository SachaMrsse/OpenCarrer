import type { AIProvider } from "./interfaces/provider";
import { anthropicProvider } from "./providers/anthropic";
import { claudeCliProvider } from "./providers/claude-cli";
import { openaiProvider } from "./providers/openai";

// To add a provider: implement AIProvider and register it here.
// See docs/adding-an-ai-provider.md.
export const aiProviders: Record<string, AIProvider> = {
  [claudeCliProvider.id]: claudeCliProvider,
  [anthropicProvider.id]: anthropicProvider,
  [openaiProvider.id]: openaiProvider,
};
