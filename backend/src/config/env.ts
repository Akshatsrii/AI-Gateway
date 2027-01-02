import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(8080),
  CORS_ORIGIN: z.string().trim().min(1).default('http://localhost:3000'),

  DATABASE_URL: z
    .string()
    .trim()
    .min(1, 'DATABASE_URL is required')
    .refine(
      (val) => val.startsWith('postgres://') || val.startsWith('postgresql://'),
      'DATABASE_URL must start with postgres:// or postgresql://'
    ),

  REDIS_URL: z
    .string()
    .trim()
    .min(1, 'REDIS_URL is required')
    .refine(
      (val) => val.startsWith('redis://') || val.startsWith('rediss://'),
      'REDIS_URL must start with redis:// or rediss://'
    ),

  ADMIN_JWT_SECRET: z
    .string()
    .trim()
    .min(16, 'ADMIN_JWT_SECRET is required and must be at least 16 characters'),

  PROVIDER_A_KEY: z.string().trim().optional().default(''),
  PROVIDER_B_KEY: z.string().trim().optional().default(''),

  CHEAP_MODEL: z.string().trim().min(1).default('gpt-4o-mini'),
  STRONG_MODEL: z.string().trim().min(1).default('gpt-4o'),
  EMBEDDING_MODEL: z.string().trim().min(1).default('text-embedding-3-small'),

  SIMILARITY_THRESHOLD: z.coerce.number().min(0).max(1).default(0.95),
  CACHE_TTL_SECONDS: z.coerce.number().int().positive().default(86400),
  REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(15000),
});

export type Env = z.infer<typeof envSchema>;

/**
 * Parse and validate environment variables. Throws an explicit error listing
 * every missing or malformed variable so the server refuses to start misconfigured.
 */
export function parseEnv(rawEnv: Record<string, string | undefined> = process.env): Env {
  const result = envSchema.safeParse(rawEnv);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join('.') || 'ENV'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  return result.data;
}

export const env: Env = parseEnv();
