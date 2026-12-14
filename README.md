# Career OS

An open-source, self-hosted **career operating system**: track job applications, prospect companies for
spontaneous applications, find the right people to contact, and get help from AI agents you control.

> Status: Phase 1 (foundation). See [docs/roadmap.md](docs/roadmap.md).

- **Your data, your keys, your server.** No central server, no mandatory account. Bring your own Anthropic,
  OpenAI, Exa and OpenClaw credentials; each one is optional.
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
- [OpenClaw agents](openclaw/README.md)
- [Add an AI provider](docs/adding-an-ai-provider.md)
- [Add an OpenClaw agent or skill](docs/adding-an-openclaw-skill.md)
- [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

## Stack

Next.js 16 · TypeScript · Tailwind CSS 4 · PostgreSQL + Drizzle · Better Auth · d3-sankey · Vitest

## License

[MIT](LICENSE). Provider costs (Anthropic, OpenAI, Exa) are billed to your own accounts.
