// Uses the local Claude Code CLI ("claude -p") so generation is billed to the
// Claude subscription logged in on this machine instead of an API key.
// Only works when the Career OS server runs on that machine (not in Docker).
// The binary path comes from the server env, never from user input.
import { execFile } from "node:child_process";
import type { AIProvider, ChatRequest } from "../interfaces/provider";

export function claudeCliEnabled() {
  return process.env.CLAUDE_CLI_ENABLED === "true";
}

function binary() {
  return process.env.CLAUDE_CLI_PATH || "claude";
}

let detected: { at: number; version: string | null } | null = null;

/**
 * Cheap local check (claude --version, no tokens used) so the owner's Claude
 * subscription shows as connected without a manual test. Cached 10 minutes.
 */
export function detectClaudeCli(): Promise<string | null> {
  if (!claudeCliEnabled()) return Promise.resolve(null);
  if (detected && Date.now() - detected.at < 600_000) return Promise.resolve(detected.version);
  return new Promise((resolve) => {
    execFile(/* turbopackIgnore: true */ binary(), ["--version"], { timeout: 5_000 }, (err, stdout) => {
      const version = err ? null : stdout.trim().split("\n")[0] || "claude";
      detected = { at: Date.now(), version };
      resolve(version);
    });
  });
}

interface CliJson {
  result?: string;
  is_error?: boolean;
  subtype?: string;
}

/** Flattens a conversation into one prompt; the CLI takes a single prompt per call. */
export function toPrompt(req: ChatRequest): string {
  if (req.messages.length === 1) return req.messages[0].content;
  return req.messages.map((m) => `${m.role === "user" ? "Utilisateur" : "Assistant"} :\n${m.content}`).join("\n\n");
}

export function runClaudeCli(req: ChatRequest, timeoutMs = 300_000): Promise<string> {
  const args = [
    "-p",
    "--output-format",
    "json",
    // No tools: the CLI only generates text, it cannot touch files or run commands.
    "--tools",
    "",
    "--no-session-persistence",
  ];
  if (req.system) args.push("--system-prompt", req.system);
  if (req.model) args.push("--model", req.model);

  return new Promise((resolve, reject) => {
    const child = execFile(
      /* turbopackIgnore: true */ binary(),
      args,
      { timeout: timeoutMs, maxBuffer: 10 * 1024 * 1024, signal: req.signal },
      (err, stdout, stderr) => {
        if (err) {
          const missing = (err as NodeJS.ErrnoException).code === "ENOENT";
          return reject(
            new Error(missing ? "Commande claude introuvable sur le serveur." : stderr.trim() || err.message),
          );
        }
        try {
          const json = JSON.parse(stdout) as CliJson;
          if (json.is_error) return reject(new Error(json.result || json.subtype || "Erreur du CLI Claude"));
          resolve(json.result ?? "");
        } catch {
          reject(new Error("Réponse illisible du CLI Claude."));
        }
      },
    );
    // Prompt goes through stdin: no length limit, no shell, no argument injection.
    child.stdin?.end(toPrompt(req));
  });
}

export const claudeCliProvider: AIProvider = {
  id: "claude-cli",
  name: "Claude (abonnement, via CLI)",
  capabilities: { tools: false, vision: false, streaming: false },
  defaultModel: "",

  async listModels() {
    return [
      { id: "opus", label: "Opus (alias CLI)" },
      { id: "sonnet", label: "Sonnet (alias CLI)" },
      { id: "haiku", label: "Haiku (alias CLI)" },
    ];
  },

  async chat(_apiKey, req) {
    const text = await runClaudeCli(req);
    return { text, model: req.model || "claude-cli" };
  },
};
