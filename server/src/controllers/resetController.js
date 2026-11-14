import { pool } from '../db/pool.js';
import { createError } from '../middleware/errors.js';

const defaultCategories = [
  ['Programming', '#6366f1', 'code', 0],
  ['Learning', '#8b5cf6', 'graduation-cap', 1],
  ['Reading', '#f59e0b', 'book-open', 2],
  ['Health', '#14b8a6', 'heart-pulse', 3],
  ['Fitness', '#f97316', 'dumbbell', 4],
  ['Worship', '#0ea5e9', 'sun', 5],
  ['Personal Development', '#ec4899', 'sparkles', 6],
  ['Other', '#64748b', 'circle', 7],
];

export async function resetData(req, res, next) {
  let client;
  let transactionStarted = false;
  try {
    if (req.body?.confirm !== true) throw createError('Set confirm to true to reset your data');
    client = await pool.connect();
    await client.query('BEGIN');
    transactionStarted = true;
    await client.query('DELETE FROM habits WHERE user_id = $1', [req.userId]);
    await client.query('DELETE FROM categories WHERE user_id = $1', [req.userId]);
    for (const [name, color, icon, sortOrder] of defaultCategories) {
      await client.query(
        `INSERT INTO categories (user_id, name, color, icon, is_default, sort_order)
         VALUES ($1, $2, $3, $4, true, $5)`,
        [req.userId, name, color, icon, sortOrder],
      );
    }
    await client.query('COMMIT');
    transactionStarted = false;
    res.json({ message: 'Your habits and categories have been reset.' });
  } catch (error) {
    if (client && transactionStarted) await client.query('ROLLBACK');
    next(error);
  } finally {
    if (client) client.release();
  }
}
