# AI Gateway — Admin Dashboard (Frontend)

React + Vite + TypeScript + Tailwind CSS + TanStack Query + Recharts dashboard for the **AI Gateway** MVP.

## Quick Start (Standalone Mock Mode)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`. Sign in with the pre-filled demo credentials (`akshat@aigateway.local` / `admin123`).

## Connect to Live Backend

Update `frontend/.env`:

```env
VITE_API_BASE_URL=http://localhost:8080
VITE_USE_MOCK=false
```

All admin routes send `Authorization: Bearer <admin-jwt-token>` and auto-refresh every 30 seconds via TanStack Query.

## Pages

- **Login** (`/login`) — Admin sign-in (protects all dashboard routes)
- **Overview** (`/`) — Summary KPI cards, Cost vs Savings chart, Avg/p95 Latency chart, cache hit breakdown & feedback stats
- **Requests** (`/requests`) — Filterable & paginated logs table with slide-over detail drawer
- **Cache** (`/cache`) — Semantic cache entries (active + shadow mode), similarity scores & delete confirmation
- **Models & Health** (`/models`) — Gateway/DB/Redis status, provider circuit breakers, cheap vs strong bar chart & pricing table
- **API Keys** (`/keys`) — Create key (one-time secret reveal + copy), inline rate-limit edit & enable/disable toggle

## Expected Backend Endpoints

- `POST /admin/login`
- `GET /admin/stats/summary?days=7`
- `GET /admin/stats/timeseries?days=7`
- `GET /admin/requests?page=1&pageSize=10&...`
- `GET /admin/cache?search=...&mode=...`
- `DELETE /admin/cache/:id`
- `GET /admin/models`
- `GET /health`
- `GET /admin/keys`
- `POST /admin/keys`
- `PATCH /admin/keys/:id`
