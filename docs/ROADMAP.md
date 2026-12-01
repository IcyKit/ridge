# RIDGE Development Roadmap

- [x] **Stage 0 — Design Exploration**: Explored 4 distinct concepts (`TOPO`, `CRUX`, `GRANITE`, `CHRONICLE`) at `/design-review`. Approved **GRANITE** after mobile & accordion refinements.
- [x] **Stage 1 — Foundation**: Repository setup, PostgreSQL schema & Goose migrations, Go modular monolith (`backend/`), Argon2id auth + CSRF, OpenAPI 3.1 contract, Granite design system tokens & AppShell.
- [x] **Stage 2 — Training Core**: Exercise catalog (45 seeded exercises + custom CRUD), strength workout editor with adaptive measurement inputs, set duplication/completion, previous results, workout history & duplication.
- [x] **Stage 3 — Climbing, Cardio & Outdoor**: Climbing session & attempt logging across 4 disciplines & 4 grading systems, personal place suggestions, cardio segments & standalone cardio/hiking workouts.
- [x] **Stage 4 — Recovery & Body Metrics**: Daily recovery check-in (`15–30s` flow), finger condition tracking, body weight & waist circumference CRUD.
- [x] **Stage 5 — Analytics**: Real PostgreSQL-backed overview, per-exercise PRs & trends, climbing grade distribution, cardio pace/elevation history, recovery & body metrics charts.
- [x] **Stage 6 — PWA, Testing & Production Readiness**: VitePWA manifest & service worker, IndexedDB user-scoped offline drafts & sync, JSON & CSV exports, unit/integration/E2E tests, Docker Compose & Caddy deployment.
