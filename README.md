# RIDGE — Личный тренировочный дневник

RIDGE is a personal training journal for strength training, rock climbing, cardio, hiking, recovery check-ins, and body metrics, built with Go, PostgreSQL, React, TypeScript, and the **GRANITE** design system.

## Quick Start (Docker Compose)

1. Configure environment:
   ```sh
   cp .env.example .env
   openssl rand -hex 24   # paste into POSTGRES_PASSWORD in .env
   ```
2. Start PostgreSQL, run migrations, seed 45 built-in exercises, and launch backend + Caddy:
   ```sh
   make dev
   ```
3. Create the initial user account (public registration is disabled by default):
   ```sh
   docker compose run --rm backend create-user \
     --email you@example.com --name "Атлет" --timezone Europe/Moscow
   ```
4. Optional development fixture (2026-11-25 «Кор и поясница», disabled when `RIDGE_ENV=production`):
   ```sh
   docker compose run --rm backend historical-fixture --email you@example.com
   ```
5. Open `http://localhost:8080`.

## Local Development

- **Backend**: `cd backend && go run ./cmd/ridge serve` (requires `DATABASE_URL` pointing to PostgreSQL)
- **Frontend**: `cd frontend && npm run dev` (proxies `/api/*` to `http://127.0.0.1:8081`)
- **Stage 0 Design Review**: `http://127.0.0.1:5173/design-review` (when running Vite dev server)

## Verification & Maintenance

```sh
make lint
make test
make build
make backup
```

See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) and [docs/DATABASE.md](docs/DATABASE.md) for backup, restore, and production deployment instructions.
