import pg from 'pg';
import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

pg.types.setTypeParser(1082, (value) => value);

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required. Add it to server/.env.');
}

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

export async function initializeDemoUser() {
  const { rows } = await pool.query(
    'SELECT id, timezone FROM users LEFT JOIN user_settings ON users.id = user_settings.user_id WHERE email = $1',
    ['demo@habitflow.app'],
  );
  if (!rows[0]) {
    throw new Error("Demo user demo@habitflow.app was not found. Seed the existing Neon database first.");
  }
  return { id: rows[0].id, timezone: rows[0].timezone || 'Africa/Mogadishu' };
}
