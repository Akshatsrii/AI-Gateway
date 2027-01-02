/**
 * AI Gateway — Independent Development Placeholders (Week 1 — Day 1)
 * ------------------------------------------------------------------
 * Aligned with shared/types.ts so Akshat and Saloni can build & test
 * independently without waiting for each other or spending API credits.
 *
 * - Akshat: uses alwaysMissExactCache & alwaysMissSemanticCache stubs.
 * - Saloni: uses MockLLMProvider & MockEmbeddingService for free tests.
 */

import type {
  ChatRequest,
  ExactCacheKeyInput,
  ExactCacheValue,
  LLMProvider,
  ProviderChatResult,
  SemanticEligibilityResult,
  SemanticLookupResult,
} from './types';

/** Akshat's placeholder: exact cache lookup always misses */
export const alwaysMissExactCache = {
  buildKey(input: ExactCacheKeyInput): string {
    return `agw:exact:placeholder:${input.apiKeyId}:${input.tier}`;
  },

  async get(_key: string): Promise<ExactCacheValue | null> {
    return null;
  },

  async set(_key: string, _value: ExactCacheValue, _ttlSeconds?: number): Promise<void> {
    // no-op until Redis exact cache is wired in
  },
};

/** Akshat's placeholder: semantic cache lookup always misses */
export const alwaysMissSemanticCache = {
  checkEligibility(_req: ChatRequest): SemanticEligibilityResult {
    return { eligible: true };
  },

  async lookup(_scopeHash: string, _question: string): Promise<SemanticLookupResult> {
    return {
      hit: false,
      served: false,
      entry: null,
      embeddingCostUsd: 0,
    };
  },
};

/** Saloni's placeholder: fake LLM provider (no real API calls, $0 cost) */
export class MockLLMProvider implements LLMProvider {
  name = 'mock_provider';

  async chat(
    req: ChatRequest,
    model: string,
    signal: AbortSignal
  ): Promise<ProviderChatResult> {
    if (signal.aborted) {
      throw new Error('Request aborted');
    }

    const lastUserMessage =
      [...req.messages].reverse().find((m) => m.role === 'user')?.content ?? '';
    const content = `[Mock ${model}] Sample response for: "${lastUserMessage.slice(0, 80)}"`;

    // Rough estimate: 1 token ≈ 4 characters
    const inputTokens = Math.max(1, Math.ceil(lastUserMessage.length / 4));
    const outputTokens = Math.max(1, Math.ceil(content.length / 4));

    return {
      content,
      inputTokens,
      outputTokens,
      finishReason: 'stop',
    };
  }
}

export interface MockEmbeddingResult {
  vector: number[];
  inputTokens: number;
  costUsd: number;
}

/** Saloni's placeholder: deterministic 1536-dim embedding vector matching VECTOR(1536) */
export class MockEmbeddingService {
  readonly model = 'mock-embedding-1536';
  readonly dimensions = 1536;

  async embed(text: string): Promise<MockEmbeddingResult> {
    const vector = new Array<number>(this.dimensions).fill(0);
    let hash = 0;
    for (let i = 0; i < text.length; i += 1) {
      hash = (hash * 31 + text.charCodeAt(i)) | 0;
    }
    for (let i = 0; i < this.dimensions; i += 1) {
      vector[i] = Math.sin(hash + i * 0.13);
    }

    return {
      vector,
      inputTokens: Math.max(1, Math.ceil(text.length / 4)),
      costUsd: 0,
    };
  }
}
