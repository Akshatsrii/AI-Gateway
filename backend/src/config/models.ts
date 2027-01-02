import type { Tier } from '../../../shared/types.js';
import { env } from './env.js';

export interface TierModelConfig {
  tier: Tier;
  primaryModel: string;
  primaryProvider: string;
  fallbackModel: string;
  fallbackProvider: string;
}

export const MODEL_CONFIG: Record<Tier, TierModelConfig> = {
  cheap: {
    tier: 'cheap',
    primaryModel: env.CHEAP_MODEL,
    primaryProvider: 'Provider A (OpenAI)',
    fallbackModel: 'gemini-2.0-flash',
    fallbackProvider: 'Provider B (Anthropic)',
  },
  strong: {
    tier: 'strong',
    primaryModel: env.STRONG_MODEL,
    primaryProvider: 'Provider A (OpenAI)',
    fallbackModel: 'claude-3-5-sonnet',
    fallbackProvider: 'Provider B (Anthropic)',
  },
};

export const EMBEDDING_CONFIG = {
  model: env.EMBEDDING_MODEL,
  dimensions: 1536,
  similarityThreshold: env.SIMILARITY_THRESHOLD,
} as const;
