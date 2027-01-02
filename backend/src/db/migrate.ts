import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closePool, pool } from './pool.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

/**
 * Migration Runner
 * ----------------
 * 1. `schema_migrations` table banata hai taaki yaad rahe kaunsi .sql file chal chuki hai.
 * 2. migrations/ folder ki saari .sql files ko sorted order mein padhta hai.
 * 3. Sirf nayi (unapplied) files ko transaction (BEGIN ... COMMIT) ke andar run karta hai.
 *    Agar beech mein error aaye to ROLLBACK ho jata hai — database half-broken nahi hota!
 */
export async function runMigrations(): Promise<string[]> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);

  const appliedResult = await pool.query<{ filename: string }>(
    'SELECT filename FROM schema_migrations ORDER BY filename ASC;'
  );
  const applied = new Set(appliedResult.rows.map((row) => row.filename));

  const files = (await readdir(MIGRATIONS_DIR))
    .filter((file) => file.endsWith('.sql'))
    .sort((a, b) => a.localeCompare(b));

  const newlyApplied: string[] = [];

  for (const filename of files) {
    if (applied.has(filename)) {
      console.log(`[migrate] skipping already applied: ${filename}`);
      continue;
    }

    const sqlPath = path.join(MIGRATIONS_DIR, filename);
    const sql = await readFile(sqlPath, 'utf8');
    const client = await pool.connect();

    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [filename]);
      await client.query('COMMIT');
      console.log(`[migrate] applied: ${filename}`);
      newlyApplied.push(filename);
    } catch (error) {
      await client.query('ROLLBACK');
      console.error(`[migrate] FAILED on ${filename}, rolled back.`);
      throw error;
    } finally {
      client.release();
    }
  }

  if (newlyApplied.length === 0) {
    console.log('[migrate] database is already up to date.');
  }

  return newlyApplied;
}

// Run directly via `npm run db:migrate`
const isDirectRun =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  runMigrations()
    .then(() => closePool())
    .catch(async (error: unknown) => {
      console.error('[migrate] error:', error);
      await closePool();
      process.exit(1);
    });
}
