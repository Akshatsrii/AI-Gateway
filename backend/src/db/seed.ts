import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closePool, pool } from './pool.js';

const EMBEDDING_DIM = 1536;

/** Plain key ka SHA-256 hash — DB mein kabhi raw API key store nahi hoti */
function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/** Deterministic unit-normalized 1536-dim vector matching pgvector VECTOR(1536) */
function makeMockVector(seedText: string): string {
  let hash = 0;
  for (let i = 0; i < seedText.length; i += 1) {
    hash = (hash * 31 + seedText.charCodeAt(i)) | 0;
  }

  const raw: number[] = [];
  let normSq = 0;
  for (let i = 0; i < EMBEDDING_DIM; i += 1) {
    const val = Math.sin(hash + i * 0.13);
    raw.push(val);
    normSq += val * val;
  }

  const norm = Math.sqrt(normSq) || 1;
  const normalized = raw.map((v) => (v / norm).toFixed(6));
  return `[${normalized.join(',')}]`;
}

/** Cost formula from docs: (inputTokens * inPrice + outputTokens * outPrice) / 1,000,000 */
function calcCost(
  inputTokens: number,
  outputTokens: number,
  inPerMillion: number,
  outPerMillion: number
): number {
  return Number(((inputTokens * inPerMillion + outputTokens * outPerMillion) / 1_000_000).toFixed(8));
}

// ---------------------------------------------------------------------------
// Deterministic Seed Fixtures (idempotent: re-running never creates duplicates)
// ---------------------------------------------------------------------------

const MODEL_PRICING = [
  { model: 'gpt-4o-mini', provider: 'provider_a', tier: 'cheap', inPrice: 0.15, outPrice: 0.6 },
  { model: 'gemini-2.0-flash', provider: 'provider_b', tier: 'cheap', inPrice: 0.1, outPrice: 0.4 },
  { model: 'gpt-4o', provider: 'provider_a', tier: 'strong', inPrice: 2.5, outPrice: 10.0 },
  { model: 'claude-3-5-sonnet', provider: 'provider_b', tier: 'strong', inPrice: 3.0, outPrice: 15.0 },
] as const;

const DEV_API_KEYS = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Support Chatbot (Prod)',
    plainKeyForDevOnly: 'agw_dev_chatbot_0000000000000001',
    rateLimitPerMin: 120,
    active: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    name: 'Internal Docs Assistant',
    plainKeyForDevOnly: 'agw_dev_docs_0000000000000002',
    rateLimitPerMin: 60,
    active: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    name: 'Staging Load Tester',
    plainKeyForDevOnly: 'agw_dev_staging_0000000000000003',
    rateLimitPerMin: 200,
    active: false,
  },
] as const;

const SEMANTIC_CACHE_ENTRIES = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    scopeHash: sha256('chatbot:cheap:default:t0.2'),
    question: 'Redis TTL kya hota hai aur expire kaise set karte hain?',
    answer:
      'Redis TTL (Time To Live) define karta hai ki koi key kitne seconds tak valid rahegi. SET key value EX 3600 ya EXPIRE key 3600 se expiry set hoti hai.',
    tier: 'cheap',
    mode: 'active',
    hitCount: 14,
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    scopeHash: sha256('docs:cheap:default:t0.2'),
    question: 'How does pgvector HNSW index speed up similarity search?',
    answer:
      'HNSW ek multi-layered graph index hai jo poora table scan karne ke bajay nearest neighbors traverse karta hai, jisse cosine search milliseconds mein hoti hai.',
    tier: 'cheap',
    mode: 'active',
    hitCount: 9,
  },
  {
    id: '22222222-2222-4222-8222-222222222203',
    scopeHash: sha256('chatbot:strong:default:t0.0'),
    question: 'Explain circuit breaker states: closed, open, and half-open.',
    answer:
      'Closed mein traffic normal chalta hai. 1 min mein 5 failures par Open (30s skip) hota hai, phir Half-Open ek test request bhejta hai.',
    tier: 'strong',
    mode: 'active',
    hitCount: 6,
  },
  {
    id: '22222222-2222-4222-8222-222222222204',
    scopeHash: sha256('chatbot:cheap:default:t0.2'),
    question: '2025 ka income tax slab kya hai?',
    answer: 'Sample 2025 tax slab entry — used to verify shadow mode rejects 2026 queries.',
    tier: 'cheap',
    mode: 'shadow',
    hitCount: 0,
  },
  {
    id: '22222222-2222-4222-8222-222222222205',
    scopeHash: sha256('docs:cheap:default:t0.2'),
    question: 'HTTP 429 error ko kaise handle karein?',
    answer:
      'Retry-After header chhota ho to wait karke retry karein, warna turant fallback provider par switch karein.',
    tier: 'cheap',
    mode: 'shadow',
    hitCount: 2,
  },
] as const;

interface SeedLogSpec {
  id: string;
  apiKeyId: string;
  model: string;
  routeReason: string;
  cacheStatus: 'exact' | 'semantic' | 'miss' | 'bypass';
  similarity: number | null;
  semanticCacheId: string | null;
  shadowMatchId: string | null;
  shadowSimilarity: number | null;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  fallbackUsed: boolean;
  errorCode: string | null;
  feedback: 1 | -1 | null;
  hoursAgo: number;
}

const REQUEST_LOGS: SeedLogSpec[] = [
  {
    id: '33333333-3333-4333-8333-333333333301',
    apiKeyId: DEV_API_KEYS[0].id,
    model: 'gpt-4o-mini',
    routeReason: 'default_cheap',
    cacheStatus: 'miss',
    similarity: null,
    semanticCacheId: null,
    shadowMatchId: null,
    shadowSimilarity: null,
    inputTokens: 48,
    outputTokens: 140,
    latencyMs: 640,
    fallbackUsed: false,
    errorCode: null,
    feedback: 1,
    hoursAgo: 1,
  },
  {
    id: '33333333-3333-4333-8333-333333333302',
    apiKeyId: DEV_API_KEYS[0].id,
    model: 'gpt-4o-mini',
    routeReason: 'default_cheap',
    cacheStatus: 'exact',
    similarity: 1,
    semanticCacheId: null,
    shadowMatchId: null,
    shadowSimilarity: null,
    inputTokens: 48,
    outputTokens: 140,
    latencyMs: 12,
    fallbackUsed: false,
    errorCode: null,
    feedback: 1,
    hoursAgo: 2,
  },
  {
    id: '33333333-3333-4333-8333-333333333303',
    apiKeyId: DEV_API_KEYS[0].id,
    model: 'gpt-4o-mini',
    routeReason: 'default_cheap',
    cacheStatus: 'semantic',
    similarity: 0.974,
    semanticCacheId: SEMANTIC_CACHE_ENTRIES[0].id,
    shadowMatchId: null,
    shadowSimilarity: null,
    inputTokens: 52,
    outputTokens: 140,
    latencyMs: 84,
    fallbackUsed: false,
    errorCode: null,
    feedback: 1,
    hoursAgo: 3,
  },
  {
    id: '33333333-3333-4333-8333-333333333304',
    apiKeyId: DEV_API_KEYS[0].id,
    model: 'gpt-4o-mini',
    routeReason: 'default_cheap',
    cacheStatus: 'miss',
    similarity: null,
    semanticCacheId: null,
    // Shadow mode review example: 2026 tax query matched 2025 entry (NOT served!)
    shadowMatchId: SEMANTIC_CACHE_ENTRIES[3].id,
    shadowSimilarity: 0.941,
    inputTokens: 28,
    outputTokens: 110,
    latencyMs: 590,
    fallbackUsed: false,
    errorCode: null,
    feedback: 1,
    hoursAgo: 5,
  },
  {
    id: '33333333-3333-4333-8333-333333333305',
    apiKeyId: DEV_API_KEYS[1].id,
    model: 'gpt-4o-mini',
    routeReason: 'default_cheap',
    cacheStatus: 'semantic',
    similarity: 0.962,
    semanticCacheId: SEMANTIC_CACHE_ENTRIES[1].id,
    shadowMatchId: null,
    shadowSimilarity: null,
    inputTokens: 60,
    outputTokens: 165,
    latencyMs: 92,
    fallbackUsed: false,
    errorCode: null,
    feedback: null,
    hoursAgo: 8,
  },
  {
    id: '33333333-3333-4333-8333-333333333306',
    apiKeyId: DEV_API_KEYS[1].id,
    model: 'claude-3-5-sonnet',
    routeReason: 'keyword:architecture',
    cacheStatus: 'miss',
    similarity: null,
    semanticCacheId: null,
    shadowMatchId: null,
    shadowSimilarity: null,
    inputTokens: 980,
    outputTokens: 540,
    latencyMs: 1180,
    fallbackUsed: false,
    errorCode: null,
    feedback: 1,
    hoursAgo: 14,
  },
  {
    id: '33333333-3333-4333-8333-333333333307',
    apiKeyId: DEV_API_KEYS[0].id,
    model: 'gemini-2.0-flash',
    routeReason: 'default_cheap',
    cacheStatus: 'miss',
    similarity: null,
    semanticCacheId: null,
    shadowMatchId: null,
    shadowSimilarity: null,
    inputTokens: 210,
    outputTokens: 290,
    latencyMs: 910,
    fallbackUsed: true,
    errorCode: null,
    feedback: null,
    hoursAgo: 20,
  },
  {
    id: '33333333-3333-4333-8333-333333333308',
    apiKeyId: DEV_API_KEYS[0].id,
    model: 'gpt-4o',
    routeReason: 'length_gt_4000',
    cacheStatus: 'bypass',
    similarity: null,
    semanticCacheId: null,
    shadowMatchId: null,
    shadowSimilarity: null,
    inputTokens: 1620,
    outputTokens: 610,
    latencyMs: 1520,
    fallbackUsed: false,
    errorCode: null,
    feedback: null,
    hoursAgo: 28,
  },
  {
    id: '33333333-3333-4333-8333-333333333309',
    apiKeyId: DEV_API_KEYS[0].id,
    model: 'gpt-4o-mini',
    routeReason: 'default_cheap',
    cacheStatus: 'miss',
    similarity: null,
    semanticCacheId: null,
    shadowMatchId: null,
    shadowSimilarity: null,
    inputTokens: 90,
    outputTokens: 0,
    latencyMs: 2450,
    fallbackUsed: true,
    errorCode: '503',
    feedback: null,
    hoursAgo: 36,
  },
  {
    id: '33333333-3333-4333-8333-333333333310',
    apiKeyId: DEV_API_KEYS[1].id,
    model: 'gpt-4o-mini',
    routeReason: 'default_cheap',
    cacheStatus: 'miss',
    similarity: null,
    semanticCacheId: null,
    shadowMatchId: SEMANTIC_CACHE_ENTRIES[4].id,
    shadowSimilarity: 0.933,
    inputTokens: 44,
    outputTokens: 120,
    latencyMs: 470,
    fallbackUsed: false,
    errorCode: null,
    feedback: null,
    hoursAgo: 48,
  },
  {
    id: '33333333-3333-4333-8333-333333333311',
    apiKeyId: DEV_API_KEYS[0].id,
    model: 'gpt-4o',
    routeReason: 'explicit_tier:strong',
    cacheStatus: 'semantic',
    similarity: 0.956,
    semanticCacheId: SEMANTIC_CACHE_ENTRIES[2].id,
    shadowMatchId: null,
    shadowSimilarity: null,
    inputTokens: 86,
    outputTokens: 290,
    latencyMs: 96,
    fallbackUsed: false,
    errorCode: null,
    feedback: 1,
    hoursAgo: 72,
  },
  {
    id: '33333333-3333-4333-8333-333333333312',
    apiKeyId: DEV_API_KEYS[1].id,
    model: 'gpt-4o-mini',
    routeReason: 'default_cheap',
    cacheStatus: 'miss',
    similarity: null,
    semanticCacheId: null,
    shadowMatchId: null,
    shadowSimilarity: null,
    inputTokens: 120,
    outputTokens: 0,
    latencyMs: 390,
    fallbackUsed: false,
    errorCode: '429',
    feedback: null,
    hoursAgo: 96,
  },
  {
    id: '33333333-3333-4333-8333-333333333313',
    apiKeyId: DEV_API_KEYS[0].id,
    model: 'gpt-4o-mini',
    routeReason: 'default_cheap',
    cacheStatus: 'exact',
    similarity: 1,
    semanticCacheId: null,
    shadowMatchId: null,
    shadowSimilarity: null,
    inputTokens: 64,
    outputTokens: 180,
    latencyMs: 11,
    fallbackUsed: false,
    errorCode: null,
    feedback: 1,
    hoursAgo: 120,
  },
  {
    id: '33333333-3333-4333-8333-333333333314',
    apiKeyId: DEV_API_KEYS[1].id,
    model: 'claude-3-5-sonnet',
    routeReason: 'keyword:debug',
    cacheStatus: 'miss',
    similarity: null,
    semanticCacheId: null,
    shadowMatchId: null,
    shadowSimilarity: null,
    inputTokens: 1120,
    outputTokens: 680,
    latencyMs: 1340,
    fallbackUsed: false,
    errorCode: null,
    feedback: -1,
    hoursAgo: 144,
  },
];

export async function runSeed(): Promise<void> {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Seed model pricing
    const priceByModel = new Map<string, (typeof MODEL_PRICING)[number]>(
      MODEL_PRICING.map((m) => [m.model, m])
    );
    for (const m of MODEL_PRICING) {
      await client.query(
        `
        INSERT INTO model_pricing (model, provider, tier, input_per_million, output_per_million)
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (model) DO UPDATE SET
          provider = EXCLUDED.provider,
          tier = EXCLUDED.tier,
          input_per_million = EXCLUDED.input_per_million,
          output_per_million = EXCLUDED.output_per_million;
        `,
        [m.model, m.provider, m.tier, m.inPrice, m.outPrice]
      );
    }

    // 2. Seed API keys (SHA-256 hash only)
    for (const key of DEV_API_KEYS) {
      const keyHash = sha256(key.plainKeyForDevOnly);
      const keyPrefix = `${key.plainKeyForDevOnly.slice(0, 12)}...${key.plainKeyForDevOnly.slice(-4)}`;
      await client.query(
        `
        INSERT INTO api_keys (id, name, key_hash, key_prefix, rate_limit_per_min, active)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (id) DO NOTHING;
        `,
        [key.id, key.name, keyHash, keyPrefix, key.rateLimitPerMin, key.active]
      );
    }

    // 3. Seed semantic cache entries (1536-dim normalized vectors)
    for (const entry of SEMANTIC_CACHE_ENTRIES) {
      const vectorLiteral = makeMockVector(entry.question);
      await client.query(
        `
        INSERT INTO semantic_cache (id, scope_hash, question, answer, tier, mode, hit_count, embedding, expires_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8::vector, now() + interval '7 days')
        ON CONFLICT (id) DO NOTHING;
        `,
        [
          entry.id,
          entry.scopeHash,
          entry.question,
          entry.answer,
          entry.tier,
          entry.mode,
          entry.hitCount,
          vectorLiteral,
        ]
      );
    }

    // 4. Seed request logs with accurate cost & saved_usd math
    for (const log of REQUEST_LOGS) {
      const pricing = priceByModel.get(log.model);
      if (!pricing) {
        throw new Error(`Missing model pricing for ${log.model}`);
      }

      const fullModelCost = calcCost(
        log.inputTokens,
        log.outputTokens,
        pricing.inPrice,
        pricing.outPrice
      );

      let costUsd = fullModelCost;
      let savedUsd = 0;

      if (log.errorCode !== null) {
        costUsd = 0;
        savedUsd = 0;
      } else if (log.cacheStatus === 'exact') {
        costUsd = 0;
        savedUsd = fullModelCost;
      } else if (log.cacheStatus === 'semantic') {
        // Tiny embedding cost only; LLM cost saved
        costUsd = 0.000002;
        savedUsd = Math.max(0, Number((fullModelCost - costUsd).toFixed(8)));
      }

      await client.query(
        `
        INSERT INTO request_logs (
          id, api_key_id, model, provider, tier, route_reason,
          cache_status, similarity, semantic_cache_id, shadow_match_id, shadow_similarity,
          input_tokens, output_tokens, cost_usd, saved_usd, latency_ms,
          fallback_used, error_code, feedback, created_at
        )
        VALUES (
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9, $10, $11,
          $12, $13, $14, $15, $16,
          $17, $18, $19, now() - ($20::int * interval '1 hour')
        )
        ON CONFLICT (id) DO NOTHING;
        `,
        [
          log.id,
          log.apiKeyId,
          pricing.model,
          pricing.provider,
          pricing.tier,
          log.routeReason,
          log.cacheStatus,
          log.similarity,
          log.semanticCacheId,
          log.shadowMatchId,
          log.shadowSimilarity,
          log.inputTokens,
          log.outputTokens,
          costUsd,
          savedUsd,
          log.latencyMs,
          log.fallbackUsed,
          log.errorCode,
          log.feedback,
          log.hoursAgo,
        ]
      );
    }

    await client.query('COMMIT');
    console.log(
      `[seed] complete: ${MODEL_PRICING.length} models, ${DEV_API_KEYS.length} api keys, ${SEMANTIC_CACHE_ENTRIES.length} semantic cache entries, ${REQUEST_LOGS.length} request logs.`
    );
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('[seed] FAILED, rolled back.');
    throw error;
  } finally {
    client.release();
  }
}

// Run directly via `npm run db:seed`
const isDirectRun =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  runSeed()
    .then(() => closePool())
    .catch(async (error: unknown) => {
      console.error('[seed] error:', error);
      await closePool();
      process.exit(1);
    });
}
