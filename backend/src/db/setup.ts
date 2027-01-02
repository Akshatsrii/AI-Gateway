import { runMigrations } from './migrate.js';
import { closePool } from './pool.js';
import { runSeed } from './seed.js';

/**
 * One-Command Database Setup (`npm run db:setup`)
 * ------------------------------------------------
 * Fresh PostgreSQL + pgvector database ko ek command mein ready karta hai:
 * 1. Saari pending SQL migrations chalata hai
 * 2. Idempotent sample pricing, API keys, semantic cache & request logs seed karta hai
 */
async function setup(): Promise<void> {
  await runMigrations();
  await runSeed();
  console.log('[db:setup] fresh database is ready!');
}

setup()
  .then(() => closePool())
  .catch(async (error: unknown) => {
    console.error('[db:setup] error:', error);
    await closePool();
    process.exit(1);
  });
