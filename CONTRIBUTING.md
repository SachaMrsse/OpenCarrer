# Contributing

Thanks for helping! Start with the [local setup](docs/getting-started.md).

## Workflow

1. Fork, then create a branch: `feat/<short-name>` or `fix/<short-name>`.
2. Keep changes small and focused. One topic per pull request.
3. Before pushing: `pnpm format && pnpm lint && pnpm typecheck && pnpm test && pnpm build`.
4. Database change? Edit `src/lib/db/schema/*`, run `pnpm db:generate`, commit the new file in `drizzle/`.

## Code layout

| Path                   | Responsibility                                           |
| ---------------------- | -------------------------------------------------------- |
| `src/app`              | Pages, layouts, server actions (UI and request handling) |
| `src/components`       | Reusable UI components                                   |
| `src/lib/db`           | Drizzle schema and database client                       |
| `src/lib/stats`        | Pure business logic (tested)                             |
| `src/lib/ai`           | AI provider abstraction                                  |
| `src/lib/search`       | Search provider abstraction                              |
| `src/lib/integrations` | Integration registry, encrypted credentials              |
| `src/lib/openclaw`     | OpenClaw gateway client and action-to-agent map          |
| `openclaw/`            | Agent definitions (SOUL.md) and skills                   |

## Rules

- Never commit secrets. `.env*` files are ignored, except `.env.example`.
- Never fake a result: a feature that is not built shows what is planned, not a button that does nothing.
- Demo data must be flagged `is_demo` and shown as such.
- Code and comments in English; UI text in French for now (i18n planned).
