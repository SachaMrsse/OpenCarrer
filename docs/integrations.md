# Integrations

All integrations are optional and independent. Configure them in **Paramètres > Intégrations**.
Statuses: Connecté, Non configuré, Non testé, Erreur de connexion, Identifiants invalides.

## AI: which one is used?

"IA utilisée par Career OS" picks the provider. **Automatique** tries, in order: Claude subscription (CLI),
Anthropic API key, OpenAI API key.

### Claude subscription (Claude Code CLI)

Runs `claude -p` on the server machine with **no tools** (`--tools ""`): it can only generate text.
The prompt goes through stdin; no shell is involved.

1. Install Claude Code and log in once: `claude`, then `/login`.
2. In `.env.local`: `CLAUDE_CLI_ENABLED=true` (optional `CLAUDE_CLI_PATH`).
3. Restart Career OS, then "Enregistrer et tester".

The binary path is a server setting on purpose: it cannot be changed from the UI, so a logged-in user can never
make the server run another program. Not available in Docker (no logged-in CLI in the container). Usage counts
against your Claude plan limits.

### Anthropic / OpenAI

API keys, billed per token by the provider. OpenAI-compatible local servers (Ollama, vLLM) can be added, see
[adding an AI provider](adding-an-ai-provider.md).

## Email (IMAP)

Career OS creates **drafts** in your mailbox (IMAP `APPEND` to the Drafts folder) and will read the inbox to
detect replies. It never sends: you review and send from your mail app.

| Provider | IMAP server                 | App password                                                        |
| -------- | --------------------------- | ------------------------------------------------------------------- |
| Gmail    | `imap.gmail.com:993`        | Turn on 2-Step Verification, then myaccount.google.com/apppasswords |
| Outlook  | `outlook.office365.com:993` | account.microsoft.com > Security                                    |
| iCloud   | `imap.mail.me.com:993`      | account.apple.com > App-Specific Passwords                          |

Use "Créer un brouillon de test" to check: a draft addressed to yourself appears in your Drafts folder.
Revoke the app password from your provider at any time.

## Contacts import (Excel / CSV)

Contacts > "Importer Excel / CSV". Columns are detected from the header row (French or English: Prénom, Nom,
Email, Société, Poste, LinkedIn, Site...) and can be corrected before import. A preview shows new rows,
duplicates (same email, same LinkedIn, or same name + company, in the file or already in Career OS) and
incomplete rows. Companies are created on the way and matched by domain, then by name; personal mailbox domains
(gmail.com, outlook.fr...) are never used as company domains. Imported emails are marked "Fourni par toi", not
"Vérifié". Domains already in your CRM are passed to search providers as `excludeDomains`.

## Exa

Search provider for company and people discovery. The connection test runs one real search.

## OpenClaw

See [openclaw/README.md](../openclaw/README.md).
