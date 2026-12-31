<div align="center">

# 🚪 AI Gateway

### One API. Lower Cost. Built for Resilience.

An intelligent LLM proxy and admin control plane that sits between your applications and model providers, handling caching, cost-aware routing, fallbacks, rate limiting and spend observability.

![Frontend](https://img.shields.io/badge/frontend-complete-10b981)
![Backend](https://img.shields.io/badge/backend-planned-f59e0b)
![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-dc382d?logo=redis&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16%20%2B%20pgvector-4169e1?logo=postgresql&logoColor=white)

[Quick Start](#-quick-start) •
[Architecture](#-architecture) •
[Dashboard](#-admin-dashboard) •
[API](#-api-reference) •
[Design Rules](#-core-design-rules) •
[Roadmap](#-team--roadmap)

</div>

---

> [!NOTE]
> **Project stage:** the admin dashboard is complete and runs on mock data. The backend gateway is **not built yet**, so backend behaviour described below is the design specification.

## 💡 Why AI Gateway?

| Without a gateway | With AI Gateway |
| --- | --- |
| You pay again for identical or similar questions | **Exact and semantic caching** reuse earlier answers |
| Every prompt goes to an expensive model | **Tier routing** picks `cheap` or `strong` and logs why |
| A provider outage breaks your app | **Retries, fallback and a circuit breaker** contain failures |
| Shared provider keys and no limits | **Hashed API keys**, per-key rate limits and separate admin auth |
| Little visibility into spend | **Dashboard** for tokens, cost, savings, latency, errors and feedback |

Applications only need to call one endpoint: `POST /v1/chat`.

---

## 📊 Status

| Module | Status | Notes |
| --- | :---: | --- |
| Admin Dashboard (`frontend/`) | ✅ Complete | Standalone mock mode (`VITE_USE_MOCK=true`), dark and light themes |
| Backend Gateway API (`backend/`) | 🗓️ Planned | Node.js, TypeScript, Express, Zod |
| Database Migrations and Seed Data | 🗓️ Planned | PostgreSQL 16 + `pgvector` |
| Docker Compose and Deployment | 🗓️ Planned | `postgres`, `redis`, `backend`, `frontend` |

---

## 🚀 Quick Start

The dashboard runs locally today with realistic mock data.

**Prerequisites:** Node.js `18+` (tested with Node `24`) and npm `9+`

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:3000** and sign in with the pre-filled demo account:

| Email | Password |
| --- | --- |
| `akshat@aigateway.local` | `admin123` |

Use the Sun/Moon button in the header to switch between **Dark Obsidian** and **Light** mode. Dashboard queries refresh every **30 seconds**.

<details>
<summary><b>Production build</b></summary>

```bash
cd frontend
npm run build
npm run preview
```

</details>

<details>
<summary><b>Connect to a live backend (once available)</b></summary>

Copy [`frontend/.env.example`](frontend/.env.example) to `frontend/.env` and set:

```env
VITE_API_BASE_URL=http://localhost:8080
VITE_USE_MOCK=false
```

</details>

---

## 🏗 Architecture

```mermaid
flowchart TD
    Client["Client App<br/>POST /v1/chat"] --> Auth["1. Auth and Rate Limit<br/>(Redis)"]
    Auth --> Validate["2. Schema Validation<br/>(Zod)"]
    Validate --> Exact{"3. Exact Cache<br/>(Redis)"}
    Exact -->|Hit| Resp(["Response"])
    Exact -->|Miss| Semantic{"4. Semantic Cache<br/>(pgvector)"}
    Semantic -->|Hit| Resp
    Semantic -->|Miss| Router["5. Router<br/>cheap vs strong"]
    Router --> Provider["6. Provider A / B<br/>retry + fallback"]
    Provider --> Log["7. Save cache and log<br/>cost and latency"]
    Log --> Resp

    Dashboard["React Admin Dashboard"] --> AdminAPI["Admin API<br/>(JWT)"]
    AdminAPI --> DB[("PostgreSQL + Redis")]
```

> [!IMPORTANT]
> **Graceful degradation:** a Redis or logging failure must not break requests. The gateway skips caching and calls the provider directly.

### Tech Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Backend | Node.js, TypeScript, Express, Zod | Gateway API, typed provider adapters, validation |
| Cache and limits | Redis | Exact cache (TTL), rate-limit counters, circuit breaker state |
| Database | PostgreSQL + `pgvector` | API keys, model pricing, request logs, embeddings (HNSW) |
| Frontend | React 18, Vite, TypeScript, Tailwind CSS v4 | Admin control plane UI |
| Data and charts | TanStack Query, Recharts, Lucide Icons | Auto-refreshing data, sparklines and charts |
| Infrastructure | Docker Compose, Nginx | One-command local stack and SPA serving |

---

## 🖥 Admin Dashboard

| Page | Route | Highlights |
| --- | --- | --- |
| **Login** | `/login` | Request pipeline preview and JWT sign-in guard |
| **Overview** | `/` | Savings banner, KPI sparklines, cost vs savings, avg/p95 latency, traffic, cache breakdown, feedback, recent activity |
| **Request Logs** | `/requests` | Quick filters, search, pagination, latency micro-bars, copyable IDs, **Pipeline Trace** drawer |
| **Semantic Cache** | `/cache` | Stored Q&A pairs, similarity meter, active/shadow filter, expiry countdown, inline delete confirmation |
| **Models and Health** | `/models` | Gateway/DB/Redis status, circuit breaker cards, cheap vs strong comparison, routing efficiency, pricing matrix |
| **API Keys** | `/keys` | One-time secret reveal, rate-limit presets (30–1000/min), inline limit editing, enable/disable |

Every page includes **loading**, **empty** and **error** states.

---

## 🔌 API Reference

> Specification for the planned backend.

### Gateway (API key auth)

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/v1/chat` | Main gateway call |
| `POST` | `/v1/feedback` | Thumbs up/down (disliked semantic cache entries are deleted) |

### Admin (JWT auth)

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `POST` | `/admin/login` | Obtain an admin JWT |
| `GET` | `/admin/stats/summary` | Requests, cost, savings, hit rate, p50/p95 latency |
| `GET` | `/admin/stats/timeseries` | Daily cost, savings, hits/misses, latency |
| `GET` | `/admin/requests` | Paginated, filterable request logs |
| `GET` | `/admin/cache` | List semantic cache entries (active and shadow) |
| `DELETE` | `/admin/cache/:id` | Remove an incorrect cache entry |
| `GET` | `/admin/models` | Model pricing and usage |
| `GET` `POST` `PATCH` | `/admin/keys` | List, create (raw key shown once), toggle, update limits |

### System

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Gateway, PostgreSQL, Redis and circuit breaker status |

---

## 🧠 Core Design Rules

### Two-level caching

| | Level 1: Exact | Level 2: Semantic |
| --- | --- | --- |
| **Store** | Redis | PostgreSQL + `pgvector` |
| **Match** | SHA-256 of tenant/API key, tier, system prompt, full message history, temperature, max tokens | Cosine similarity via HNSW index |
| **Scope and expiry** | TTL, default 24h | `scope_hash` and `expires_at > now()` |
| **Rollout** | Active | Starts in **shadow mode** until evaluated; initial threshold `0.95` |

**Wrong-hit guardrails**
- Skip the semantic cache for multi-turn chats, time-sensitive queries (`"aaj"`, `"abhi"`, `"latest"`), high temperature and `cache: false`.
- Validate numbers, dates, negation and named entities.

### Rule-based routing

1. If `tier` is not `auto`, use the requested tier.
2. Otherwise, route to `strong` if the prompt is longer than 4000, or contains a code fence, `debug`, `prove`, `architecture`, `analyze` or `step by step`.
3. Everything else goes to `cheap`.

### Fallback and circuit breaker

| Failure | Behaviour |
| --- | --- |
| Timeout, `500`, `502`, `503` | 1 retry with backoff, then fallback provider |
| `429` | Wait and retry if `Retry-After` is small, else fallback |
| `400`, `401`, `403` | No retry (alert on auth errors) |

**Circuit breaker (Redis):** 5 failures within 1 minute skip the provider for 30 seconds, then a probe request is sent.

### Cost formula

```text
cost_usd = (inputTokens × inputPrice + outputTokens × outputPrice) / 1,000,000 + embeddingCost
```

Cache hits record `saved_usd`.

---

## 📁 Repository Structure

```text
AI-Gateway/
├── .gitignore
├── README.md
└── frontend/                  # Admin Dashboard (implemented)
    ├── Dockerfile
    ├── nginx.conf
    ├── .env.example
    ├── package.json
    └── src/
        ├── api/               # API client, per-resource modules, mock data
        ├── components/        # Layout, charts, tables, filters, badges, state views
        ├── context/           # AuthContext, ThemeContext
        ├── hooks/             # useSummary, useRequests, useCache, useModels, useKeys
        ├── pages/             # Login, Overview, Requests, Cache, Models, ApiKeys
        ├── types/             # Shared TypeScript interfaces
        └── utils/             # formatCurrency, formatDate
```

---

## ⚙️ Environment Variables (Planned Backend)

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

> [!CAUTION]
> Never commit `.env` files or expose provider keys in the frontend. Only SHA-256 hashes of client API keys are stored in PostgreSQL, and default request logs do not store raw prompt text.

---

## 👥 Team & Roadmap

| Area | Akshat (Gateway Core) | Saloni (Cache and Insights) |
| --- | --- | --- |
| **Backend** | Chat API, auth, providers, routing, fallback, rate limit, cost logging | Exact and semantic cache, feedback, stats, cache admin, admin login |
| **Frontend** | Requests, Models, API Keys pages | Layout, Login, Overview, Cache pages |
| **Infra** | Docker Compose and deployment | Database migrations and seed data |
| **Quality** | Unit, failure and load tests (k6) | Integration tests, semantic cache evaluation (200+ pairs) |

| Week | Goal |
| :---: | --- |
| **1** | Shared contracts, Express + Docker setup, first provider, DB migrations, dashboard shell, Redis exact cache |
| **2** | Second provider, router, cost logging, API key auth, embeddings, semantic search in shadow mode, admin login |
| **3** | Retry/fallback, circuit breaker, rate limit, `/health`, stats/keys/cache APIs, dashboard on real data |
| **4** | Semantic evaluation (precision over recall), unit/integration/failure/load tests, HTTPS deploy, demo video |

**Out of scope for MVP:** streaming, multi-tenant teams, budget alerts, ML-based routing and prompt versioning.
