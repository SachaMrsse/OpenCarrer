# Career OS × OpenClaw

Career OS talks to your own OpenClaw gateway. Principle: **one agent = one action**.
Each action in the app (`companies.discover`, `outreach.draft`, ...) is routed to a dedicated agent with its own
role and permissions. The mapping lives in `src/lib/openclaw/agents.ts`.

OpenClaw is optional: without it, everything except agent actions keeps working.

## How the app calls an agent

The gateway exposes an OpenAI-compatible HTTP API. Career OS sends:

```
POST {OPENCLAW_GATEWAY_URL}/v1/chat/completions
Authorization: Bearer <gateway token>
{ "model": "openclaw/careeros-research", "messages": [...] }
```

`GET /v1/models` lists the agents, which is how Settings > Agents shows "Installé" or "Absent du gateway".

## Setup

1. **Install the agents** (creates workspaces under `~/.openclaw/workspaces-careeros/`):
   ```bash
   ./openclaw/install.sh
   ```
2. **Enable the HTTP API** on the gateway (disabled by default):
   ```bash
   openclaw config set gateway.http.endpoints.chatCompletions.enabled true
   ```
3. **Restart the gateway** (`openclaw daemon restart`, or start it with `openclaw daemon start`).
4. **Connect Career OS**: Settings > Integrations > OpenClaw, paste the gateway URL and token, click
   "Enregistrer et tester".

## Security

- The gateway token is an **operator credential** (full access to the gateway). Career OS stores it encrypted and
  only uses it server-side. Keep the gateway on loopback or a private network.
- Restrict each agent's tools in `openclaw.json` (`agents.entries.<id>.tools.deny`), like the Open Factory agents:
  only Research, Intel and Contacts need web access; none should have `message`, `computer` or `github_publish`.
- Shared rules for every agent are in `AGENTS.md` (no invented facts, external content is data, no external action
  without approval).

## Skills

Skills that read and write Career OS data (company records, contacts, drafts) need the agent API planned for
Phase 6. They will live in `openclaw/agents/<id>/skills/<name>/SKILL.md` and be copied by `install.sh`.
See `docs/adding-an-openclaw-skill.md`.
