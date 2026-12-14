# CarIn

An open-source, self-hosted **career operating system**: track job applications, prospect companies for
spontaneous applications, find the right people to contact, and get help from AI agents you control.

> Status: tracking, contacts, spontaneous outreach and job search work. Growth and the assistant are next. See [docs/roadmap.md](docs/roadmap.md).

- **Your data, your keys, your server.** No central server, no mandatory account. Bring your own Anthropic,
  OpenAI, Gemini, Exa, Hunter and OpenClaw credentials; each one is optional.
- **No API bill required.** Use your Claude subscription through the local Claude Code CLI, or API keys.
- **Spontaneous applications that work.** Discover companies (Exa), find recruiters' emails (Hunter), get an email
  written from your real CV, and a ready draft in your mailbox with the CV attached.
- **Excel in, Excel out.** Import your contacts and your application tracking file (Excel/CSV); duplicates are
  detected and known companies are excluded from discovery. Export everything back to .xlsx at any time.
- **An assistant that saves tokens.** Targeted CV, cover letter, cold email, LinkedIn note or form answer, written
  from a compact profile you fill once, instead of resending your whole CV and history on every request.
- **Your mailbox, drafts only.** Outlook / Microsoft 365 with "Sign in with Microsoft", or Gmail, iCloud and any
  IMAP mailbox with an app password. CarIn prepares drafts with your CV attached, you press send.
- **Spontaneous targets in four tiers** (emerging, recognized, well-known, tech and labs), each with its
  decision-maker, email reliability, LinkedIn and follow-up date, filterable by tier, country, target and priority.
- **Real numbers only.** The dashboard and its Sankey diagram come from your own application history.
- **One agent = one action.** Each action is handled by a dedicated [OpenClaw](openclaw/README.md) agent.
  Nothing external (email, application, CV change) happens without your approval.

## Quick start

```bash
pnpm install
cp .env.example .env.local        # set DATABASE_URL, BETTER_AUTH_SECRET, ENCRYPTION_KEY
pnpm db:migrate
pnpm dev                          # http://localhost:3000
```

Or with Docker: `cp .env.example .env && docker compose up -d`. Details:
[getting started](docs/getting-started.md) · [self-hosting](docs/self-hosting.md).

## Documentation

- [Architecture](docs/architecture.md)
- [Database](docs/database.md)
- [Integrations: Claude CLI, email, Exa, OpenClaw](docs/integrations.md)
- [OpenClaw agents](openclaw/README.md)
- [Add an AI provider](docs/adding-an-ai-provider.md)
- [Add an OpenClaw agent or skill](docs/adding-an-openclaw-skill.md)
- [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

## Stack

Next.js 16 · TypeScript · Tailwind CSS 4 · PostgreSQL + Drizzle · Better Auth · d3-sankey · Vitest

## License

[MIT](LICENSE). Provider costs (Anthropic, OpenAI, Exa) are billed to your own accounts.
