#!/usr/bin/env bash
# Installs the Career OS agent team into your local OpenClaw.
# Read openclaw/README.md first. This changes your OpenClaw configuration.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
STATE="${OPENCLAW_STATE_DIR:-$HOME/.openclaw}"
BASE="$STATE/workspaces-careeros"
MODEL="${CAREEROS_AGENT_MODEL:-anthropic/claude-sonnet-5-5}"

for dir in "$ROOT"/agents/*/; do
  id="$(basename "$dir")"
  ws="$BASE/$id"
  mkdir -p "$ws"
  cp "$ROOT/AGENTS.md" "$ws/AGENTS.md"
  cp "$dir/SOUL.md" "$ws/SOUL.md"
  [ -d "$dir/skills" ] && cp -R "$dir/skills" "$ws/"
  if openclaw agents list 2>/dev/null | grep -q "$id"; then
    echo "= $id already exists, workspace files updated"
  else
    openclaw agents add "$id" --workspace "$ws" --model "$MODEL" --non-interactive
    echo "+ $id added"
  fi
done

echo
echo "Done. Next: enable the gateway HTTP API (see README), restart the gateway,"
echo "then test the connection in Career OS > Settings > Integrations."
