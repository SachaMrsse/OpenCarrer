# Self-hosting (Docker / VPS)

```bash
git clone https://github.com/SachaMrsse/Robin.git robin && cd robin
cp .env.example .env
# Fill BETTER_AUTH_SECRET, ENCRYPTION_KEY (openssl rand -base64 32), NEXT_PUBLIC_APP_URL, POSTGRES_PASSWORD
docker compose up -d
```

Compose starts Postgres, applies migrations, then the app on `127.0.0.1:3000`. On a VPS, put a reverse proxy
(Caddy, nginx) with HTTPS in front and set `NEXT_PUBLIC_APP_URL` to the public URL.

External providers (Anthropic, OpenAI, Exa) are paid by you on your own accounts. Robin has no central
server and no subscription.

## Update

```bash
git pull && docker compose up -d --build
```

## Backup and restore

Without Docker, one command saves the database and the uploaded files (CV, letters) in a dated folder:

```bash
pnpm backup                    # into ./backups, or BACKUP_DIR from .env.local
pnpm backup /Volumes/MyDrive   # onto an external drive
```

With Docker:

```bash
docker compose exec db pg_dump -U robin -Fc robin > backups/robin_$(date +%F).dump
docker compose exec -T db pg_restore -U robin -d robin --clean < backups/robin_YYYY-MM-DD.dump
```

Keep `ENCRYPTION_KEY` with your backups: without it, saved API keys cannot be decrypted
(you would just have to enter them again; other data is not affected).
