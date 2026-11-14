import { pool } from '../db/pool.js';
import { createError } from '../middleware/errors.js';

function categoryFields(body) {
  if (!body.name || typeof body.name !== 'string' || !body.name.trim()) throw createError('Category name is required');
  return {
    name: body.name.trim(),
    color: body.color || '#10b981',
    icon: body.icon || 'circle',
    sort_order: Number.isInteger(body.sort_order) ? body.sort_order : 100,
  };
}

export async function listCategories(req, res, next) {
  try {
    const { rows } = await pool.query(
      'SELECT id, name, color, icon, is_default, sort_order FROM categories WHERE user_id = $1 ORDER BY sort_order, name',
      [req.userId],
    );
    res.json({ categories: rows });
  } catch (error) {
    next(error);
  }
}

export async function createCategory(req, res, next) {
  try {
    const fields = categoryFields(req.body);
    const { rows } = await pool.query(
      `INSERT INTO categories (user_id, name, color, icon, is_default, sort_order)
       VALUES ($1, $2, $3, $4, false, $5) RETURNING id, name, color, icon, is_default, sort_order`,
      [req.userId, fields.name, fields.color, fields.icon, fields.sort_order],
    );
    res.status(201).json({ category: rows[0] });
  } catch (error) {
    if (error.code === '23505') return next(createError('A category with this name already exists', 409, 'DUPLICATE_CATEGORY'));
    next(error);
  }
}

export async function updateCategory(req, res, next) {
  try {
    const fields = categoryFields(req.body);
    const { rows } = await pool.query(
      `UPDATE categories SET name = $1, color = $2, icon = $3, sort_order = $4, updated_at = NOW()
       WHERE id = $5 AND user_id = $6 AND is_default = false
       RETURNING id, name, color, icon, is_default, sort_order`,
      [fields.name, fields.color, fields.icon, fields.sort_order, req.params.id, req.userId],
    );
    if (!rows[0]) throw createError('Custom category not found', 404, 'NOT_FOUND');
    res.json({ category: rows[0] });
  } catch (error) {
    if (error.code === '23505') return next(createError('A category with this name already exists', 409, 'DUPLICATE_CATEGORY'));
    next(error);
  }
}

export async function deleteCategory(req, res, next) {
  try {
    const category = await pool.query(
      'SELECT is_default FROM categories WHERE id = $1 AND user_id = $2',
      [req.params.id, req.userId],
    );
    if (!category.rows[0]) throw createError('Category not found', 404, 'NOT_FOUND');
    if (category.rows[0].is_default) throw createError('Default categories cannot be deleted', 400, 'DEFAULT_CATEGORY');
    const { rowCount } = await pool.query(
      'DELETE FROM categories WHERE id = $1 AND user_id = $2 AND is_default = false',
      [req.params.id, req.userId],
    );
    if (!rowCount) throw createError('Category not found', 404, 'NOT_FOUND');
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}
