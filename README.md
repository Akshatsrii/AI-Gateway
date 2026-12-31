<div align="center">

<img src="assets/banner.svg" alt="AI Gateway: apps connect through one gateway to multiple LLM providers" width="100%">

# 🚪 AI Gateway

### One API. Lower Cost. Built for Resilience.

An intelligent LLM proxy and admin control plane that sits between your applications and model providers, handling caching, cost-aware routing, fallbacks, rate limiting and spend observability.

![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-dc382d?logo=redis&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16%20%2B%20pgvector-4169e1?logo=postgresql&logoColor=white)

[Quick Start](#-quick-start) •
[Architecture](#-architecture) •
[Dashboard](#-admin-dashboard) •
[API](#-api-reference) •
[Design Rules](#-core-design-rules)

</div>

---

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

## 🚀 Quick Start

Run the dashboard locally with realistic sample data.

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

### Request Lifecycle

```mermaid
sequenceDiagram
    participant C as Client App
    participant G as AI Gateway
    participant R as Redis
    participant P as PostgreSQL
    participant L as LLM Provider
    C->>G: POST /v1/chat
    G->>R: Check API key limit and exact cache
    alt Exact hit
        R-->>G: Cached response
    else Exact miss
        G->>P: Semantic search
        alt Semantic hit (active mode)
            P-->>G: Cached response
        else Miss or shadow mode
            G->>L: Call cheap or strong model
            L-->>G: Response
            G->>R: Save exact cache
            G->>P: Save embedding
        end
    end
    G->>P: Log cost and latency
    G-->>C: Response
```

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

<!-- Screenshots: assets/ me PNG daalein aur is block ko uncomment karein
### Screenshots
![Overview](assets/overview.png)
![Request Logs](assets/requests.png)
-->

---

## 🔌 API Reference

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

```mermaid
flowchart TD
    Q["Exact cache miss"] --> S{"Multi-turn, time-sensitive,<br/>high temperature or cache false?"}
    S -->|Yes| L["Call LLM"]
    S -->|No| M{"Similarity at least 0.95?"}
    M -->|No| L
    M -->|Yes| V{"Numbers, dates, negation<br/>and entities match?"}
    V -->|No| L
    V -->|Yes| A{"Shadow mode?"}
    A -->|Yes| L
    A -->|No| H(["Return cached answer"])
```

### Rule-based routing

```mermaid
flowchart LR
    P["Request"] --> T{"tier = auto?"}
    T -->|No| E["Use requested tier"]
    T -->|Yes| K{"Long prompt or<br/>complex keyword?"}
    K -->|Yes| S["strong model"]
    K -->|No| C["cheap model"]
```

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

```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> Open : 5 failures in 1 minute
    Open --> HalfOpen : after 30 seconds
    HalfOpen --> Closed : probe succeeds
    HalfOpen --> Open : probe fails
```

### Feedback loop

```mermaid
flowchart LR
    U["User rating<br/>POST /v1/feedback"] --> D{"Thumbs down on a<br/>semantic cache answer?"}
    D -->|Yes| X["Delete cache entry"]
    D -->|No| K["Record feedback"]
```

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
├── assets/                    # README images
└── frontend/                  # Admin Dashboard
    ├── Dockerfile
    ├── nginx.conf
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
