# Integrations

All integrations are optional and independent. Configure them in **Paramètres > Intégrations**.
Statuses: Connecté, Non configuré, Non testé, Erreur de connexion, Identifiants invalides.

## AI: which one is used?

"IA utilisée par Career OS" picks the provider. **Automatique** tries, in order: Claude subscription (CLI, owner
only, when enabled), Anthropic API key, OpenAI API key.

**Open-source default: API keys only.** The Claude CLI option is off (`CLAUDE_CLI_ENABLED=false`), hidden in the
UI, and forced off in Docker.

### Claude subscription (Claude Code CLI)

Runs `claude -p` on the server machine with **no tools** (`--tools ""`): it can only generate text.
The prompt goes through stdin; no shell is involved.

1. Install Claude Code and log in once: `claude`, then `/login`.
2. In `.env.local`: `CLAUDE_CLI_ENABLED=true` (optional `CLAUDE_CLI_PATH`).
3. Restart Career OS. The card shows "Connecté" automatically (`claude --version`, no tokens used); only the
   instance owner (first account) can use it.

The binary path is a server setting on purpose: it cannot be changed from the UI, so a logged-in user can never
make the server run another program. Not available in Docker (no logged-in CLI in the container). Usage counts
against your Claude plan limits.

### Anthropic / OpenAI

API keys, billed per token by the provider. OpenAI-compatible local servers (Ollama, vLLM) can be added, see
[adding an AI provider](adding-an-ai-provider.md).

## Email (IMAP)

Career OS creates **drafts** in your mailbox (IMAP `APPEND` to the Drafts folder) and will read the inbox to
detect replies. It never sends: you review and send from your mail app.

| Provider | IMAP server            | App password                                                        |
| -------- | ---------------------- | ------------------------------------------------------------------- |
| Gmail    | `imap.gmail.com:993`   | Turn on 2-Step Verification, then myaccount.google.com/apppasswords |
| iCloud   | `imap.mail.me.com:993` | account.apple.com > App-Specific Passwords                          |

The IMAP server is deduced from the address when the field is left on its default. **Outlook, Hotmail and most
Microsoft 365 (school or company) mailboxes do not work**: Microsoft turned off password logins for IMAP in
September 2024 and requires OAuth, which Career OS does not support yet.

Use "Créer un brouillon de test" to check: a draft addressed to yourself appears in your Drafts folder.
Revoke the app password from your provider at any time.

## Contacts import (Excel / CSV)

Contacts > "Importer Excel / CSV". Columns are detected from the header row (French or English: Prénom, Nom,
Email, Société, Poste, LinkedIn, Site...) and can be corrected before import. A preview shows new rows,
duplicates (same email, same LinkedIn, or same name + company, in the file or already in Career OS) and
incomplete rows. Companies are created on the way and matched by domain, then by name; personal mailbox domains
(gmail.com, outlook.fr...) are never used as company domains. Imported emails are marked "Fourni par toi", not
"Vérifié". Domains already in your CRM are passed to search providers as `excludeDomains`.

## Applications import and export (Excel)

Candidatures > "Importer mon fichier de suivi". Recognized columns: Entreprise, Poste, Type (offer or
spontaneous), Statut (free text such as "Envoyé", "Entretien", "Refus" is mapped), Date d'envoi, Lien, Source,
Notes. A row with the same company, title and type as an existing application is skipped.

Exports (`/export/applications`, `/export/contacts`, `/export/companies`, `/export/all`) produce .xlsx files whose
column names the importers recognize, so a file can go out and back in. Demo data is never exported.

## Hunter

Finds public professional emails per company domain: HR / talent acquisition first, then founders and
executives when the company has few HR contacts. Each contact keeps its Hunter confidence score and the public
pages the address was seen on. Statuses: "Trouvé, non vérifié", "Supposé" (pattern-based), "Vérifié" (only after
Hunter's verifier says valid), "Invalide". Costs: account check free, domain search 1 credit, verification 0.5.
Key: hunter.io/api-keys, then `HUNTER_API_KEY` or Paramètres.

## Exa

Search provider for company discovery (category `company`, known domains excluded), job offer search, and
reading a company's site (`/contents` with a summary) to find a real reason to reach out. The connection test runs
one real search.

## Spontaneous application flow

Spontanées > Découvrir (Exa) > Suivre > company page: 1. analyse (Exa) 2. contacts (Hunter, or added by hand) 3. "Générer l'email personnalisé": the AI gets the profile, the CV text and the company brief; web content is fenced
as untrusted data and the prompt forbids inventing facts 4. "Créer le brouillon dans ma boîte": IMAP draft with the CV
in the email's language attached (file name containing `-fr` / `-en`, else the default CV) and a spontaneous
application in "En préparation". You send from your mail app, then set the status to "Envoyée".

CVs are stored on the server disk (`./storage`, git-ignored, or the `uploads` Docker volume). Back it up with the
database.

## OpenClaw

See [openclaw/README.md](../openclaw/README.md).
