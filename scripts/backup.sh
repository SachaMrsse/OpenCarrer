#!/usr/bin/env bash
# Backs up Robin (database + uploaded files) into one dated folder.
# Usage: pnpm backup                     -> $BACKUP_DIR (or ./backups)
#        pnpm backup /Volumes/MyDrive    -> an external drive
# The dump contains encrypted keys: keep ENCRYPTION_KEY (in .env.local) to restore them.
set -euo pipefail
cd "$(dirname "$0")/.."

env_value() { grep -E "^$1=" .env.local 2>/dev/null | tail -1 | cut -d= -f2- | tr -d '"' || true; }
DATABASE_URL="${DATABASE_URL:-$(env_value DATABASE_URL)}"
STORAGE_DIR="${STORAGE_DIR:-$(env_value STORAGE_DIR)}"
STORAGE_DIR="${STORAGE_DIR:-./storage}"
DEST_ROOT="${1:-${BACKUP_DIR:-$(env_value BACKUP_DIR)}}"
DEST_ROOT="${DEST_ROOT:-./backups}"

[ -d "$DEST_ROOT" ] || { echo "Dossier introuvable : $DEST_ROOT (disque branché ?)"; exit 1; }
DEST="$DEST_ROOT/$(date +%Y-%m-%d_%H%M)_robin-backup"
mkdir -p "$DEST"

pg_dump --no-owner --format=custom --file "$DEST/robin.dump" "$DATABASE_URL"
[ -d "$STORAGE_DIR" ] && cp -Rp "$STORAGE_DIR" "$DEST/storage"
echo "Sauvegarde faite : $DEST"
echo "Restaurer : pg_restore --clean --no-owner -d <base> \"$DEST/robin.dump\", puis recopie storage/."
