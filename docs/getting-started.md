# Getting started (local development)

Requirements: Node.js 22+, pnpm, PostgreSQL 15+ (local install or Docker).

```bash
git clone https://github.com/SachaMrsse/OpenCarrer.git career-os
cd career-os
pnpm install
cp .env.example .env.local
```

Fill `.env.local`:

- `DATABASE_URL`: your Postgres. Quick option with Docker:
  `docker run -d --name careeros-db -e POSTGRES_USER=careeros -e POSTGRES_PASSWORD=careeros -e POSTGRES_DB=careeros -p 5432:5432 postgres:17-alpine`
- `BETTER_AUTH_SECRET` and `ENCRYPTION_KEY`: run `openssl rand -base64 32` twice.

Then:

```bash
pnpm db:migrate   # create the tables
pnpm dev          # http://localhost:3000
```

Create your account on the login page ("Premier lancement ? Créer un compte"), then set `ALLOW_SIGNUP=false`
and restart to close sign-ups.

Add your API keys in **Paramètres > Intégrations**. None is required to start.

## Useful commands

| Command                        | What it does                             |
| ------------------------------ | ---------------------------------------- |
| `pnpm dev`                     | Dev server with hot reload               |
| `pnpm test`                    | Unit tests (Vitest)                      |
| `pnpm lint` / `pnpm typecheck` | ESLint / TypeScript checks               |
| `pnpm db:generate`             | Create a migration after a schema change |
| `pnpm db:migrate`              | Apply migrations                         |
| `pnpm db:studio`               | Browse the database in the browser       |
