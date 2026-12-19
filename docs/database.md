# Database

Schema: `src/lib/db/schema/` (Drizzle). Migrations: `drizzle/` (plain SQL, committed).

| Table                                        | Purpose                                                                                                                                                          |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `user`, `session`, `account`, `verification` | Better Auth                                                                                                                                                      |
| `profiles`                                   | Career profile (headline, target roles/sectors/locations, skills, links)                                                                                         |
| `user_settings`                              | Preferences, hidden dashboard widgets                                                                                                                            |
| `integration_credentials`                    | One row per user and provider. Secret encrypted (AES-256-GCM), hint, status                                                                                      |
| `companies`                                  | CRM. Unique `(user_id, domain)`; `is_favorite` = followed; `intel` = site brief; `tier`, `country`, `target`, `priority`, `score` = spontaneous targeting (0004) |
| `contacts`                                   | People. `email_status`, `confidence`, `sources` (public pages), unique email per user                                                                            |
| `applications`                               | `kind` = job or spontaneous, current `status`                                                                                                                    |
| `application_events`                         | Append-only status history. Feeds the Sankey diagram                                                                                                             |
| `resumes`                                    | Uploaded CVs: file on disk (`STORAGE_DIR`), extracted text, default flag                                                                                         |
| `email_drafts`                               | Outreach emails: Robin draft, or `in_mailbox` once saved to the Drafts folder                                                                                    |
| `agent_runs`                                 | Audit trail of agent actions                                                                                                                                     |

Every domain table has `user_id` with `ON DELETE CASCADE`: deleting a user deletes all their data.
Tables from the spec that the app does not use yet (goals, learning resources, ...) will be added with the
phase that needs them. Back up `./storage` (CV files) together with the database.

Change the schema: edit the schema file, `pnpm db:generate --name <change>`, review the SQL, `pnpm db:migrate`.
