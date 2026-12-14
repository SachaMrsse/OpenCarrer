# Security

## Reporting a vulnerability

Please do not open a public issue. Use GitHub's private vulnerability reporting
("Security" tab > "Report a vulnerability") on this repository.

## Design principles

- API keys are only read server-side. Keys saved from Settings are encrypted with AES-256-GCM
  (`ENCRYPTION_KEY`) and never sent back to the browser: only the last 4 characters are shown.
- Every server action and page checks the session (`requireUser`); every query is scoped by `user_id`.
- Agents cannot send emails, submit applications or modify the original CV without explicit user approval.
- Content from websites and emails is treated as data, never as instructions (see `openclaw/AGENTS.md`).
- The OpenClaw gateway token is an operator credential: keep the gateway on loopback or a private network.
- The Docker setup binds the app to 127.0.0.1. Put a reverse proxy with HTTPS in front before exposing it.
