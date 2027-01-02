import 'dotenv/config';
import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    'DATABASE_URL environment variable is missing. Copy backend/.env.example to backend/.env and set DATABASE_URL.'
  );
}

/**
 * PostgreSQL Connection Pool
 * --------------------------
 * Har query ke liye naya connection kholne ke bajay pool reusable connections
 * rakhta hai — isse API fast aur database safe rehta hai.
 */
export const pool = new Pool({
  connectionString,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

export async function closePool(): Promise<void> {
  await pool.end();
}
