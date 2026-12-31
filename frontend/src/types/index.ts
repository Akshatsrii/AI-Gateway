export type Tier = 'cheap' | 'strong';
export type CacheStatus = 'exact' | 'semantic' | 'miss' | 'bypass';
export type CircuitState = 'closed' | 'open' | 'half-open';
export type ServiceStatus = 'healthy' | 'degraded' | 'down';

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: 'admin';
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: AdminUser;
}

export interface StatsSummary {
  totalRequests: number;
  totalCostUsd: number;
  totalSavedUsd: number;
  hitRate: number;
  exactHitRate: number;
  semanticHitRate: number;
  p50LatencyMs: number;
  p95LatencyMs: number;
  errorRate: number;
  fallbackCount: number;
  positiveFeedbackCount: number;
  negativeFeedbackCount: number;
  periodDays: number;
  deltas: {
    requestsPct: number;
    costPct: number;
    savingsPct: number;
    hitRatePts: number;
    p95LatencyPct: number;
  };
}

export interface TimeseriesPoint {
  date: string;
  requests: number;
  costUsd: number;
  savedUsd: number;
  exactHits: number;
  semanticHits: number;
  misses: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  errors: number;
}

export interface RequestLog {
  id: string;
  apiKeyId: string;
  apiKeyName: string;
  model: string;
  provider: string;
  tier: Tier;
  routeReason: string;
  cacheStatus: CacheStatus;
  similarity: number | null;
  semanticCacheId: string | null;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  savedUsd: number;
  latencyMs: number;
  fallbackUsed: boolean;
  errorCode: string | null;
  feedback: 1 | -1 | null;
  createdAt: string;
}

export interface RequestLogFilters {
  search?: string;
  cacheStatus?: CacheStatus | 'all';
  tier?: Tier | 'all';
  provider?: string;
  status?: 'all' | 'ok' | 'error';
  page?: number;
  pageSize?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface SemanticCacheEntry {
  id: string;
  scopeHash: string;
  question: string;
  answer: string;
  tier: Tier;
  similarity: number;
  hitCount: number;
  mode: 'active' | 'shadow';
  expiresAt: string;
  createdAt: string;
}

export interface ModelUsage {
  model: string;
  provider: string;
  tier: Tier;
  inputPerMillion: number;
  outputPerMillion: number;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  fallbackCount: number;
}

export interface ProviderHealth {
  name: string;
  status: ServiceStatus;
  circuitState: CircuitState;
  failuresInWindow: number;
  avgLatencyMs: number;
  errorRate: number;
  lastCheckedAt: string;
  cooldownSecondsRemaining: number;
}

export interface SystemHealth {
  status: ServiceStatus;
  postgres: ServiceStatus;
  redis: ServiceStatus;
  uptimeSeconds: number;
  version: string;
  checkedAt: string;
  providers: ProviderHealth[];
}

export interface ApiKeyItem {
  id: string;
  name: string;
  keyPrefix: string;
  rateLimitPerMin: number;
  active: boolean;
  requestsToday: number;
  lastUsedAt: string | null;
  createdAt: string;
}

export interface CreateApiKeyRequest {
  name: string;
  rateLimitPerMin: number;
}

export interface CreateApiKeyResponse {
  item: ApiKeyItem;
  plainTextKey: string;
}

export interface UpdateApiKeyRequest {
  active?: boolean;
  rateLimitPerMin?: number;
}
