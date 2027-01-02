-- AI Gateway: Final Shared PostgreSQL + pgvector Schema (Day 1 Contract)
-- Agreed by Akshat (Gateway Core) and Saloni (Cache & Insights)

CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Gateway Client API Keys (only SHA-256 hash stored; never plaintext)
CREATE TABLE IF NOT EXISTS api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  key_hash TEXT UNIQUE NOT NULL,
  key_prefix TEXT NOT NULL,
  rate_limit_per_min INT NOT NULL DEFAULT 60 CHECK (rate_limit_per_min > 0),
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Model Pricing Registry (rates per 1M tokens in USD)
CREATE TABLE IF NOT EXISTS model_pricing (
  model TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  tier TEXT NOT NULL CHECK (tier IN ('cheap', 'strong')),
  input_per_million NUMERIC(10, 4) NOT NULL CHECK (input_per_million >= 0),
  output_per_million NUMERIC(10, 4) NOT NULL CHECK (output_per_million >= 0)
);

-- 3. Level-2 Semantic Cache (pgvector HNSW cosine similarity)
-- Note: Defined before request_logs so request_logs.semantic_cache_id can reference it.
CREATE TABLE IF NOT EXISTS semantic_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope_hash TEXT NOT NULL,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  tier TEXT NOT NULL CHECK (tier IN ('cheap', 'strong')),
  mode TEXT NOT NULL DEFAULT 'shadow' CHECK (mode IN ('active', 'shadow')),
  hit_count INT NOT NULL DEFAULT 0 CHECK (hit_count >= 0),
  embedding VECTOR(1536) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_semantic_cache_scope_expires
  ON semantic_cache (scope_hash, expires_at);

CREATE INDEX IF NOT EXISTS idx_semantic_cache_embedding_hnsw
  ON semantic_cache USING hnsw (embedding vector_cosine_ops);

-- 4. Gateway Request Logs (never stores raw prompt text by default)
CREATE TABLE IF NOT EXISTS request_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  api_key_id UUID NOT NULL REFERENCES api_keys(id) ON DELETE RESTRICT,
  model TEXT NOT NULL,
  provider TEXT NOT NULL,
  tier TEXT NOT NULL CHECK (tier IN ('cheap', 'strong')),
  route_reason TEXT NOT NULL,
  cache_status TEXT NOT NULL CHECK (cache_status IN ('exact', 'semantic', 'miss', 'bypass')),
  similarity REAL,
  semantic_cache_id UUID REFERENCES semantic_cache(id) ON DELETE SET NULL,
  -- Shadow mode review fields (records what would have matched without serving it)
  shadow_match_id UUID REFERENCES semantic_cache(id) ON DELETE SET NULL,
  shadow_similarity REAL,
  input_tokens INT NOT NULL DEFAULT 0 CHECK (input_tokens >= 0),
  output_tokens INT NOT NULL DEFAULT 0 CHECK (output_tokens >= 0),
  cost_usd NUMERIC(12, 8) NOT NULL DEFAULT 0 CHECK (cost_usd >= 0),
  saved_usd NUMERIC(12, 8) NOT NULL DEFAULT 0 CHECK (saved_usd >= 0),
  latency_ms INT NOT NULL DEFAULT 0 CHECK (latency_ms >= 0),
  fallback_used BOOLEAN NOT NULL DEFAULT false,
  error_code TEXT,
  feedback SMALLINT CHECK (feedback IN (1, -1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_request_logs_created_at
  ON request_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_request_logs_api_key_created_at
  ON request_logs (api_key_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_request_logs_semantic_cache_id
  ON request_logs (semantic_cache_id)
  WHERE semantic_cache_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_request_logs_shadow_match_id
  ON request_logs (shadow_match_id)
  WHERE shadow_match_id IS NOT NULL;
