import "server-only";
import { getAIPreference } from "@/lib/data/settings";
import { claudeCliEnabled } from "./providers/claude-cli";
import { resolveCredential } from "@/lib/integrations/credentials";
import { getIntegration, hasCredentials } from "@/lib/integrations/registry";
import type { AIProvider } from "./interfaces/provider";
import { aiProviders } from "./registry";

// "auto" prefers the Claude subscription (no per-token cost), then API keys.
export const AI_ORDER = ["claude-cli", "anthropic", "openai", "gemini"] as const;
export type AIChoice = "auto" | (typeof AI_ORDER)[number];

export interface ResolvedAI {
  provider: AIProvider;
  apiKey: string;
  model?: string;
}

/** Returns the AI provider to use for this user, or null if none is configured. */
export async function resolveAI(userId: string): Promise<ResolvedAI | null> {
  let choice = await getAIPreference(userId);
  // The local CLI is owner-only: a stored "claude-cli" for anyone else means "auto".
  if (choice === "claude-cli") {
    const cli = await resolveCredential(userId, getIntegration("claude-cli")!);
    if (!cli.ownerAccess || !claudeCliEnabled()) choice = "auto";
  }
  // The chosen AI first; if it is not connected, the others rather than nothing.
  const candidates = choice === "auto" ? AI_ORDER : [choice, ...AI_ORDER.filter((id) => id !== choice)];
  for (const id of candidates) {
    const def = getIntegration(id)!;
    const cred = await resolveCredential(userId, def);
    if (cred.unreadable || !hasCredentials(def, cred, Boolean(cred.ownerAccess))) continue;
    return { provider: aiProviders[id], apiKey: cred.secret ?? "", model: cred.config.model || undefined };
  }
  return null;
}
