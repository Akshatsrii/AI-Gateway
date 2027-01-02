# Database Migrations & Seed Data (Week 1 — Day 2)

Owned by **Saloni (Cache & Insights)**. Schema matches [`shared/schema.sql`](../../../shared/schema.sql) exactly.

## Files
- [`pool.ts`](./pool.ts) — Shared PostgreSQL `Pool` configured via `DATABASE_URL`.
- [`migrations/001_initial_schema.sql`](./migrations/001_initial_schema.sql) — Enables `vector` + `pgcrypto` and creates `api_keys`, `model_pricing`, `semantic_cache` (with HNSW index), and `request_logs` (with `semantic_cache_id` + shadow-mode fields).
- [`migrate.ts`](./migrate.ts) — Tracks applied files in `schema_migrations` and runs each new migration inside a SQL transaction (`BEGIN` / `COMMIT` / `ROLLBACK`).
- [`seed.ts`](./seed.ts) — Idempotent seed data (4 models, 3 hashed dev API keys, 5 semantic cache entries with 1536-dim vectors, 14 realistic request logs including shadow-mode rows).
- [`setup.ts`](./setup.ts) — One-command runner (`migrate` + `seed`).

## Quick Start (One Command)

```bash
cd backend
cp .env.example .env
npm install
npm run db:setup
```

Individual commands:
- `npm run db:migrate` — Apply pending SQL migrations only.
- `npm run db:seed` — Insert sample dev data (safe to run multiple times).
- `npm run typecheck` — Type-check TypeScript files without emitting JS.

## Local pgvector Container (if Docker Compose isn't up yet)

```bash
docker run -d --name agw-postgres \
  -e POSTGRES_USER=gateway \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=gateway \
  -p 5432:5432 \
  pgvector/pgvector:pg16
```
