export type Tier = 'cheap' | 'strong';
export type RequestedTier = 'auto' | Tier;
export type CacheStatus = 'exact' | 'semantic' | 'miss' | 'bypass';
export type CacheMode = 'active' | 'shadow';
export type CircuitState = 'closed' | 'open' | 'half-open';
export type ServiceStatus = 'healthy' | 'degraded' | 'down';
export type MessageRole = 'system' | 'user' | 'assistant';
export type FinishReason = 'stop' | 'length' | 'error';
export type FeedbackValue = 1 | -1;

// ============================================================================
// Gateway Client API (/v1/chat, /v1/feedback)
// ============================================================================

export interface ChatMessage {
  role: MessageRole;
  content: string;
}

export interface ChatRequest {
  messages: ChatMessage[];
  tier?: RequestedTier;
  cache?: boolean;
  temperature?: number;
  maxTokens?: number;
}

export interface ChatUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface ChatResponse {
  id: string;
  content: string;
  model: string;
  provider: string;
  tier: Tier;
  routeReason: string;
  cache: CacheStatus;
  similarity: number | null;
  semanticCacheId: string | null;
  usage: ChatUsage;
  costUsd: number;
  savedUsd: number;
  latencyMs: number;
  fallbackUsed: boolean;
}

export interface FeedbackRequest {
  requestId: string;
  feedback: FeedbackValue;
}

export interface FeedbackResponse {
  requestId: string;
  feedback: FeedbackValue;
  deletedSemanticCacheId: string | null;
}

export interface ApiErrorResponse {
  error: string;
  code: string;
  details?: unknown;
}

// ============================================================================
// Provider Adapter Contract
// ============================================================================

export interface ProviderChatResult {
  content: string;
  inputTokens: number;
  outputTokens: number;
  finishReason: FinishReason;
}

export interface LLMProvider {
  name: string;
  chat(req: ChatRequest, model: string, signal: AbortSignal): Promise<ProviderChatResult>;
}

// ============================================================================
// Routing & Caching Internal Contracts (Akshat <-> Saloni)
// ============================================================================

export interface RouteDecision {
  tier: Tier;
  reason: string;
}

export interface ExactCacheKeyInput {
  apiKeyId: string;
  tier: Tier;
  systemPrompt: string;
  messages: ChatMessage[];
  temperature: number;
  maxTokens: number;
}

export interface ExactCacheValue {
  content: string;
  model: string;
  provider: string;
  tier: Tier;
  usage: ChatUsage;
  originalCostUsd: number;
  createdAt: string;
}

export interface SemanticEligibilityResult {
  eligible: boolean;
  reason?: string;
}

export interface SemanticCacheEntry {
  id: string;
  scopeHash: string;
  question: string;
  answer: string;
  tier: Tier;
  similarity: number;
  hitCount: number;
  mode: CacheMode;
  expiresAt: string;
  createdAt: string;
}

export interface SemanticLookupResult {
  hit: boolean;
  served: boolean; // false when mode === 'shadow'
  entry: SemanticCacheEntry | null;
  embeddingCostUsd: number;
}

// ============================================================================
// Admin Auth (/admin/login)
// ============================================================================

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

// ============================================================================
// Admin Stats (/admin/stats/summary, /admin/stats/timeseries)
// ============================================================================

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

// ============================================================================
// Admin Request Logs (/admin/requests)
// ============================================================================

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
  shadowMatchId?: string | null;
  shadowSimilarity?: number | null;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  savedUsd: number;
  latencyMs: number;
  fallbackUsed: boolean;
  errorCode: string | null;
  feedback: FeedbackValue | null;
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

// ============================================================================
// Models & System Health (/admin/models, /health)
// ============================================================================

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

// ============================================================================
// API Keys (/admin/keys)
// ============================================================================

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
