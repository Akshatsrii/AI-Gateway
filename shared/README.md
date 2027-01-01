# Shared Contracts (Week 1 — Day 1)

Agreed source of truth between **Akshat (Gateway Core)** and **Saloni (Cache & Insights)** so both can build independently without integration mismatches.

## Files

- [types.ts](./types.ts) — All shared TypeScript interfaces: gateway chat/feedback payloads, `LLMProvider` adapter contract, cache/router interfaces, and admin dashboard DTOs (100% aligned with `frontend/src/types/index.ts`).
- [schema.sql](./schema.sql) — Final PostgreSQL 16 + `pgvector` schema (`api_keys`, `model_pricing`, `semantic_cache`, `request_logs`), including the `request_logs.semantic_cache_id -> semantic_cache.id` foreign key (`ON DELETE SET NULL`) and HNSW cosine index.
- [api-samples.json](./api-samples.json) — Example request/response JSON payloads for every `/v1/*`, `/admin/*`, and `/health` endpoint.

## Redis Key Conventions

| Purpose | Key Pattern | TTL |
| --- | --- | --- |
| Exact cache | `agw:exact:<sha256>` | `CACHE_TTL_SECONDS` (default `86400` = 24h) |
| Per-key rate limit | `agw:rl:<apiKeyId>:<epochMinute>` | `60` seconds |
| Provider circuit state | `agw:cb:<providerSlug>:state` | `30` seconds when `open` |
| Provider failure window | `agw:cb:<providerSlug>:fails` | `60` seconds |

## Auth Boundaries

- **Gateway endpoints (`/v1/chat`, `/v1/feedback`):** Require a client gateway API key (`Authorization: Bearer agw_...`), matched via `SHA-256` against `api_keys.key_hash` (`active = true`).
- **Admin endpoints (`/admin/*`):** Require an Admin JWT issued by `POST /admin/login`. Client gateway API keys must never grant access to `/admin/*`.
- **Health endpoint (`GET /health`):** Public system status (no secrets exposed).

## Independent Placeholders Until Integration

- **Akshat (Week 1):** Can stub exact/semantic cache lookups to always return a miss while building `/v1/chat`, provider adapters, router, fallback, rate limiter, and logger.
- **Saloni (Week 1–2):** Can use `api-samples.json` + DB seed data + a mock `LLMProvider` while building exact cache, `pgvector` semantic search, shadow mode, feedback, and stats endpoints.
