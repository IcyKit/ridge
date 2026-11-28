# RIDGE deployment and operations

## Local and production configuration

Use `make dev` for local Compose. It builds images, starts PostgreSQL, migrates the database, seeds the built-in catalog, and starts the backend and Caddy. Once initialized, `docker compose up -d --wait` starts the same installation. The local listener binds to loopback.

For an internet-facing host, configure DNS and a firewall for ports 80 and 443, put the generated database password in a restricted `.env` file, and set these environment values for your domain:

```dotenv
RIDGE_ENV=production
RIDGE_ORIGIN=https://training.example.com
RIDGE_SITE=training.example.com
RIDGE_HTTP_BIND=0.0.0.0
RIDGE_HTTP_PORT=80
RIDGE_HTTPS_PORT=443
```

Caddy manages TLS for a configured public site. The Go server requires an HTTPS application origin in production and sends Secure, HttpOnly, SameSite=Lax session cookies. The API and PostgreSQL ports are internal to Compose. The database connection uses the isolated Compose network. For a separate PostgreSQL host, configure verified TLS with the appropriate `DATABASE_URL`. Production uses a persistent database volume and never imports personal fixtures automatically.

Use a separate trusted proxy address or CIDR in `RIDGE_TRUSTED_PROXY` if per-client IP limits need to distinguish users behind your Caddy proxy. Keep the backend unreachable except through the proxy. If no trusted range is supplied, the limiter uses the direct peer and also limits each normalized account independently.

`/healthz` indicates process health. `/readyz` checks PostgreSQL and the required migrated tables. Check both after deployment. Run database migrations before routing traffic to a new version. `make migrate-down` reverts one migration and can remove training data. Back up the database before attempting a rollback.

## Back up and restore

Run `make backup` with the database running. This writes a pg_dump custom archive under `backups/` with restricted permissions. Keep encrypted copies outside the deployment host.

Verify a backup in an isolated Compose installation or restore into a new scratch database before scheduling a cutover:

```sh
docker compose exec -T postgres createdb -U ridge ridge_restore_check
docker compose exec -T postgres pg_restore -U ridge \
  --exit-on-error --no-owner -d ridge_restore_check < path/to/ridge.dump
docker compose exec -T postgres psql -U ridge -d ridge_restore_check \
  -c 'SELECT count(*) FROM workouts;'
```

To cut over, stop API writers and take a fresh backup. Point a separately configured backend at the restored database, run migrations and readiness checks, then switch the proxy during the maintenance window. Check login and sample records before reopening traffic. A database archive contains password hashes and session hashes, so apply the same access controls as to the live database. A user JSON/CSV export contains training data and belongs to an individual account.

## Local source development

Use Go 1.26.11 or newer and Node.js 22.12 or newer. Run an accessible PostgreSQL instance and set `DATABASE_URL` for the backend. The following commands use the Vite proxy on `http://127.0.0.1:5180`:

```sh
cd backend
go run ./cmd/ridge migrate-up
go run ./cmd/ridge seed
go run ./cmd/ridge create-user --email you@example.com --name "Your name"
RIDGE_ORIGIN=http://127.0.0.1:5180 go run ./cmd/ridge serve
```

In another terminal run `npm --prefix frontend ci` and `npm --prefix frontend run dev`. For a backend at a different address, set `RIDGE_DEV_API` for Vite.

## Automated checks

Run `make lint` and `make test`. Export `RIDGE_TEST_DATABASE_URL` for integration tests. For end-to-end tests, create two fresh accounts on a disposable installation, export `RIDGE_E2E_EMAIL`, `RIDGE_E2E_PASSWORD`, `RIDGE_E2E_OTHER_EMAIL`, and `RIDGE_E2E_OTHER_PASSWORD`, then run:

```sh
cd frontend
npx playwright install chromium
RIDGE_E2E_EXTERNAL=1 RIDGE_E2E_BASE_URL=http://localhost:8080 npm run test:e2e
```

The external URL must match the running server's allowed origin. The test suite writes its own records. GitHub Actions runs checks against an ephemeral PostgreSQL service and the built frontend.

## Continuous deployment (GitHub Actions -> VPS)

Every push to `main` first runs `.github/workflows/ci.yml` (`RIDGE CI`). Once `RIDGE CI` succeeds, `.github/workflows/deploy.yml` (`RIDGE Deploy`) connects to the production host via SSH and runs `sh infra/deploy.sh main`:

1. Pulls the latest `main` commit.
2. Takes a PostgreSQL backup (`make backup`) when the database is already running.
3. Rebuilds `backend` and `caddy`, applies migrations (`migrate-up`) and seeds (`seed`), and updates running containers.
4. Verifies `/ridge healthcheck`.

Required GitHub repository secrets:
- `DEPLOY_HOST`: VPS IP address or hostname
- `DEPLOY_USER`: SSH user with Docker access (e.g., `deploy` or `root`)
- `DEPLOY_SSH_KEY`: Private SSH key authorized on the VPS
- `DEPLOY_PORT`: Optional SSH port (defaults to `22`)
- `DEPLOY_PATH`: Optional repository directory on the VPS (defaults to `/opt/ridge`)
