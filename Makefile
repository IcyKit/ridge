SHELL := /bin/sh
COMPOSE ?= docker compose
GO ?= go
SQLC ?= sqlc
BACKUP_DIR ?= backups

.PHONY: dev build test lint migrate-up migrate-down generate seed backup

dev: build
	$(COMPOSE) up -d --wait postgres
	$(COMPOSE) run --rm --no-deps backend migrate-up
	$(COMPOSE) run --rm --no-deps backend seed
	$(COMPOSE) up -d --wait

build:
	$(COMPOSE) build

test:
	cd backend && $(GO) test ./...
	npm --prefix frontend test

lint:
	@test -z "$$(gofmt -l backend)" || { gofmt -l backend; exit 1; }
	cd backend && $(GO) vet ./...
	npm --prefix frontend run lint
	npm --prefix frontend run typecheck

migrate-up:
	$(COMPOSE) run --rm backend migrate-up

migrate-down:
	$(COMPOSE) run --rm backend migrate-down

generate:
	cd backend && $(SQLC) generate
	npm --prefix frontend run generate

seed:
	$(COMPOSE) run --rm backend seed

backup:
	@umask 077 && mkdir -p "$(BACKUP_DIR)" && \
	tmp="$$(mktemp "$(BACKUP_DIR)/ridge-$$(date -u +%Y%m%dT%H%M%SZ).XXXXXX")" && \
	target="$$tmp.dump" && \
	if $(COMPOSE) exec -T postgres pg_dump --username ridge --dbname ridge --format custom > "$$tmp"; then \
	  mv "$$tmp" "$$target" && printf '%s\n' "$$target"; \
	else rm -f "$$tmp"; exit 1; fi
