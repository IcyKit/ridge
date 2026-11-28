# RIDGE Architecture

RIDGE is a personal training journal built as a Go modular monolith + PostgreSQL backend with a React/TypeScript PWA frontend using the approved **GRANITE** design system.

## Repository Layout

```text
backend/                 Go modular monolith, Goose migrations, sqlc queries, tests
api/openapi.yaml         Canonical OpenAPI 3.1 contract
frontend/                React 19 + TypeScript + Vite + Tailwind + shadcn/ui + PWA
  src/app/               Router, AuthProvider, QueryClient, AppShell
  src/pages/             Route pages (Dashboard, ActiveWorkout, History, Climbing, etc.)
  src/features/          Workout editor, Climbing editor, Cardio segments, Sync
  src/entities/          Domain helpers, measurement configs, formatting
  src/shared/            API client, generated OpenAPI schema, IndexedDB offline store, UI
  src/prototypes/        Isolated Stage 0 /design-review prototypes
infra/                   Dockerfiles and Caddy reverse proxy config
docs/                    Product, Design, Database, Architecture, Deployment, Roadmap
```

## Key Architectural Decisions
- **Contract-driven API**: `api/openapi.yaml` is the source of truth; `frontend/src/shared/api/schema.ts` is generated via `openapi-typescript`.
- **Transactional workout aggregates**: Creating or updating a workout executes in a single PostgreSQL transaction with optimistic `revision` concurrency checks and idempotent client UUID creation.
- **Session & CSRF security**: Argon2id password hashing, `HttpOnly` opaque session cookies, per-session `X-CSRF-Token` header for mutations, same-origin enforcement, and login rate limiting.
- **Scoped Offline PWA**: `vite-plugin-pwa` caches static app shell assets only (never private `/api/*` JSON). IndexedDB (`ridge-local`) caches the authenticated user's exercise catalog and active workout drafts keyed by `[userId, workoutId]`, with explicit sync and conflict preservation.
