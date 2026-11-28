#!/usr/bin/env sh
set -eu

BRANCH="${1:-main}"

if [ ! -f .env ]; then
  echo "Missing .env file in $(pwd). Configure .env before running deploy." >&2
  exit 1
fi

git fetch origin "$BRANCH"
git checkout "$BRANCH"
git pull --ff-only origin "$BRANCH"

docker compose up -d --wait postgres

# Create a safety backup before applying new migrations.
mkdir -p backups
if docker compose exec -T postgres pg_isready -U ridge -d ridge >/dev/null 2>&1; then
  make backup || true
fi

docker compose build backend caddy
docker compose run --rm --no-deps backend migrate-up
docker compose run --rm --no-deps backend seed
docker compose up -d --wait --remove-orphans

docker compose exec -T backend /ridge healthcheck
docker compose ps
