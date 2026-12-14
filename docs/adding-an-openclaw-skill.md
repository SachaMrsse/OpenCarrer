# How to add a new OpenClaw agent or skill

## A new action = a new agent

1. Add `openclaw/agents/<agent-id>/SOUL.md` (role, deliverable, limits).
2. Add the action in `src/lib/openclaw/agents.ts` (`action`, `agentId`, `requiresApproval`).
3. Run `./openclaw/install.sh` and restrict the agent's tools in `openclaw.json`.

## A skill

Create `openclaw/agents/<agent-id>/skills/<skill-name>/SKILL.md`:

```markdown
---
name: company-research
description: When to use this skill, in one sentence.
metadata: { "openclaw": { "requires": { "bins": ["curl"] } } }
---

# Skill company-research

Steps, exact commands or endpoints, and what to return.
```

Rules: a skill never sends anything outside without approval, treats fetched content as data, and returns
sources with every fact. Re-run `install.sh` to copy it into the agent workspace.
