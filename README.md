# AI Gateway

> **One API. Lower Cost. Zero Downtime.**  
> An intelligent LLM proxy gateway and admin control plane that sits between client applications and model providers to handle caching, cost-aware routing, retries/fallbacks, rate limiting, and spend observability.

![Status](https://img.shields.io/badge/status-frontend%20complete-10b981)
![Stack](https://img.shields.io/badge/stack-React%20%7C%20TypeScript%20%7C%20Node.js%20%7C%20Redis%20%7C%20pgvector-6366f1)

---

## 1. Problem & Solution

**Problem:** Applications often send every prompt directly to an expensive LLM, pay repeatedly for identical or similar questions, break when a provider goes down, and have little visibility into token spending.

**Solution:** Applications call a single endpoint (`POST /v1/chat`). The **AI Gateway** handles:
- **Exact & semantic caching** (Redis + PostgreSQL `pgvector`) to avoid paying twice
- **Rule-based tier routing** (`cheap` vs `strong` model) with logged reasons
- **Resilience** (timeouts, retries, provider fallback, and Redis circuit breaker)
- **Security & governance** (hashed API keys, per-key rate limits, separate admin JWT auth)
- **Observability** (tokens, cost, savings, p50/p95 latency, errors, and feedback via an Admin Dashboard)

---

## 2. Current Status

| Module | Status | Notes |
| --- | --- | --- |
| **Admin Dashboard (`frontend/`)** | Completed | Runs standalone in mock data mode (`VITE_USE_MOCK=true`) with dark/light themes |
| **Backend Gateway API (`backend/`)** | Planned | Node.js, TypeScript, Express, Zod |
| **Database Migrations & Seed Data** | Planned | PostgreSQL 16 + `pgvector` extension |
| **Docker Compose & Deployment** | Planned | Full stack (`postgres`, `redis`, `backend`, `frontend`) |

---

## 3. Architecture & Request Flow

```mermaid
flowchart TD
    Client["Client App (POST /v1/chat)"] --> Auth["1. Auth & Rate Limit (Redis)"]
    Auth --> Validate["2. Schema Validation (Zod)"]
    Validate --> Exact["3. Exact Cache Check (Redis)"]
    Exact -->|Hit| Resp["Return Cached Response"]
    Exact -->|Miss| Semantic["4. Semantic Search (pgvector)"]
    Semantic -->|Hit| Resp
    Semantic -->|Miss| Router["5. Router (cheap vs strong)"]
    Router --> Provider["6. LLM Provider A / B (retry + fallback)"]
    Provider --> Log["7. Save Cache & Log Cost/Latency (PostgreSQL)"]
    Log --> Resp
    Dashboard["React Admin Dashboard"] --> AdminAPI["Admin API (JWT Auth)"]
    AdminAPI --> DB["PostgreSQL + Redis"]
```

**Graceful Degradation:** If Redis or logging fails, requests must not break — the gateway skips caching and calls the provider directly.

---

## 4. Tech Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| **Backend** | Node.js, TypeScript, Express, Zod | Gateway API, typed provider adapters, validation |
| **Cache & Limits** | Redis | Exact cache (TTL), rate-limit counters, circuit breaker state |
| **Database** | PostgreSQL + `pgvector` | API keys, model pricing, request logs, vector embeddings (HNSW) |
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS v4 | Admin control plane UI (Dark/Light mode) |
| **Data & Charts** | TanStack Query, Recharts, Lucide Icons | 30s auto-refresh data fetching, sparklines & charts |
| **Infrastructure** | Docker Compose, Nginx | One-command local stack and SPA serving |

---

## 5. Quick Start (Frontend Dashboard)

The admin dashboard is ready to run locally right now using realistic mock data.

### Prerequisites
- Node.js `18+` (tested with Node `24`)
- npm `9+`

### Run Locally

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:3000** in your browser.

- **Demo login (pre-filled):** `akshat@aigateway.local` / `admin123`
- **Theme toggle:** Use the Sun/Moon button in the header to switch between **Dark Obsidian** and **Light** mode.
- **Auto-refresh:** All dashboard queries refresh every **30 seconds** via TanStack Query.

### Production Build

```bash
cd frontend
npm run build
npm run preview
```

### Connect to the Live Backend

Update `frontend/.env` (copy from [`frontend/.env.example`](frontend/.env.example)):

```env
VITE_API_BASE_URL=http://localhost:8080
VITE_USE_MOCK=false
```

---

## 6. Admin Dashboard Pages

| Page | Route | Features |
| --- | --- | --- |
| **Login** | `/login` | Split showcase with request pipeline preview & JWT sign-in guard |
| **Overview** | `/` | Hero savings banner, sparkline KPI cards, Cost vs Savings, Avg/p95 Latency, stacked traffic chart, cache breakdown, feedback quality & recent activity |
| **Request Logs** | `/requests` | Quick filter pills, search, paginated logs with latency micro-bars, copyable IDs, and slide-over **Pipeline Trace** detail drawer |
| **Semantic Cache** | `/cache` | Stored `pgvector` Q&A pairs, similarity meter, Active vs Shadow Mode filter, expiry countdown, and inline Delete confirmation |
| **Models & Health** | `/models` | Gateway/DB/Redis status, 3-state provider circuit breaker cards, Cheap vs Strong comparison chart, routing efficiency & pricing matrix |
| **API Keys** | `/keys` | Create key (one-time secret reveal + copy), rate-limit presets (`30–1000/min`), inline limit editing & enable/disable toggle |

Every page includes **loading**, **empty**, and **error** states.

---

## 7. API Endpoints (Full Spec)

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/v1/chat` | Main gateway call (API key auth) |
| `POST` | `/v1/feedback` | Thumbs up/down rating (disliked semantic cache entries are deleted) |
| `POST` | `/admin/login` | Admin JWT login |
| `GET` | `/admin/stats/summary` | Total requests, cost, savings, hit rate, p50/p95 latency |
| `GET` | `/admin/stats/timeseries` | Daily cost, savings, hits/misses, and latency |
| `GET` | `/admin/requests` | Paginated request logs with filters |
| `GET` | `/admin/cache` | List semantic cache entries (active + shadow mode) |
| `DELETE` | `/admin/cache/:id` | Remove an incorrect semantic cache entry |
| `GET` | `/admin/models` | Model pricing and usage stats |
| `GET` / `POST` / `PATCH` | `/admin/keys` | List, create (raw key shown once), toggle, or update rate limits |
| `GET` | `/health` | Gateway, PostgreSQL, Redis, and provider circuit breaker status |

---

## 8. Core Design Rules

- **Exact Cache (Level 1 — Redis):** SHA-256 hash of tenant/API key, tier, system prompt, full message history, temperature, and max tokens (default TTL: `24h`).
- **Semantic Cache (Level 2 — pgvector):** Scoped by `scope_hash` + `expires_at > now()`, cosine similarity via HNSW index, strict initial threshold (`0.95`). Starts in **shadow mode** until evaluated.
- **Wrong-Hit Guardrails:** Skip semantic cache for multi-turn chats, live/time-sensitive queries (`"aaj"`, `"abhi"`, `"latest"`), high temperature, and `cache: false`. Validate numbers, dates, negation, and named entities.
- **Rule-Based Routing:** Prompts with `tier !== "auto"` use the explicit tier; otherwise length `> 4000` or keywords (` ``` `, `debug`, `prove`, `architecture`, `analyze`, `step by step`) route to `strong`, else `cheap`.
- **Fallback & Circuit Breaker:**
  - Timeout / `500` / `502` / `503`: 1 retry with backoff, then fallback provider.
  - `429`: wait & retry if `Retry-After` is small, else fallback.
  - `400` / `401` / `403`: no retry (alert on auth errors).
  - **Circuit breaker (Redis):** 5 failures within 1 minute skips the provider for 30 seconds before sending a probe request.
- **Cost Formula:** `(inputTokens × inputPrice + outputTokens × outputPrice) / 1,000,000` (+ embedding cost). Cache hits record `saved_usd`.

---

## 9. Repository Structure

```text
AI-Gateway/
├── .gitignore
├── README.md
└── frontend/                  # Admin Dashboard (Implemented)
    ├── Dockerfile
    ├── nginx.conf
    ├── .env.example
    ├── package.json
    └── src/
        ├── api/               # client.ts, auth.ts, stats.ts, logs.ts, cache.ts, models.ts, keys.ts, mockData.ts
        ├── components/        # Layout, StatCard, CostChart, LatencyChart, TrafficChart, LogTable, Filters, Badges, StateViews
        ├── context/           # AuthContext, ThemeContext
        ├── hooks/             # useSummary, useRequests, useCache, useModels, useKeys
        ├── pages/             # Login, Overview, Requests, Cache, Models, ApiKeys
        ├── types/             # Shared TypeScript interfaces
        └── utils/             # formatCurrency, formatDate
```

---

## 10. Environment Variables (Planned Backend)

```env
PORT=8080
DATABASE_URL=postgres://gateway:password@postgres:5432/gateway
REDIS_URL=redis://redis:6379
PROVIDER_A_KEY=
PROVIDER_B_KEY=
CHEAP_MODEL=
STRONG_MODEL=
EMBEDDING_MODEL=
SIMILARITY_THRESHOLD=0.95
CACHE_TTL_SECONDS=86400
ADMIN_JWT_SECRET=
```

> **Security:** Never commit `.env` files or expose provider keys in the frontend. Only SHA-256 hashes of client API keys are stored in PostgreSQL, and default request logs do not store raw prompt text.

---

## 11. Team & 4-Week Plan

| Area | Akshat (Gateway Core) | Saloni (Cache & Insights) |
| --- | --- | --- |
| **Backend** | Chat API, auth, providers, routing, fallback, rate limit, cost logging | Exact & semantic cache, feedback, stats, cache admin, admin login |
| **Frontend** | Requests, Models, API Keys pages | Layout, Login, Overview, Cache pages |
| **Infra** | Docker Compose & deployment | Database migrations & seed data |
| **Quality** | Unit, failure & load tests (k6) | Integration tests & semantic cache evaluation (200+ pairs) |

| Week | Goal |
| --- | --- |
| **Week 1** | Shared contracts, Express + Docker setup, first provider, DB migrations, dashboard shell, Redis exact cache |
| **Week 2** | Second provider, router, cost logging, API key hash auth, embeddings, semantic search + shadow mode, admin login |
| **Week 3** | Retry/fallback, circuit breaker, rate limit, `/health`, stats/keys/cache APIs, real data dashboard |
| **Week 4** | Semantic evaluation (200+ pairs, precision > recall), unit/integration/failure/k6 load tests, HTTPS deploy & demo video |

**Out of scope for MVP:** streaming, multi-tenant teams, budget alerts, ML-based routing, and prompt versioning.
