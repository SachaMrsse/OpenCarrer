# Database

Schema: `src/lib/db/schema/` (Drizzle). Migrations: `drizzle/` (plain SQL, committed).

| Table                                        | Purpose                                                                             |
| -------------------------------------------- | ----------------------------------------------------------------------------------- |
| `user`, `session`, `account`, `verification` | Better Auth                                                                         |
| `profiles`                                   | Career profile (headline, targets, links)                                           |
| `user_settings`                              | Preferences, hidden dashboard widgets                                               |
| `integration_credentials`                    | One row per user and provider. Secret encrypted (AES-256-GCM), hint, status         |
| `companies`                                  | CRM. Unique `(user_id, domain)` prevents duplicates                                 |
| `contacts`                                   | People, with `email_status` (unknown, guessed, verified), source, verification date |
| `applications`                               | `kind` = job or spontaneous, current `status`                                       |
| `application_events`                         | Append-only status history. Feeds the Sankey diagram                                |
| `agent_runs`                                 | Audit trail of agent actions                                                        |

Every domain table has `user_id` with `ON DELETE CASCADE`: deleting a user deletes all their data.
Tables from the spec that the app does not use yet (resumes, email drafts, goals, ...) will be added with
the phase that needs them.

Change the schema: edit the schema file, `pnpm db:generate --name <change>`, review the SQL, `pnpm db:migrate`.
