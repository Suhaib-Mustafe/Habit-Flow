import { pool } from '../db/pool.js';
import { getTodayInTimezone, isValidDate } from '../utils/date.js';
import { applySchedule, validateSchedule } from '../services/scheduleService.js';
import { getHabitEndDate } from '../services/habitDurationService.js';
import { getUserSettings } from '../services/settingsService.js';
import { createError } from '../middleware/errors.js';

const habitColumns = 'h.id, h.name, h.description, h.icon, h.color, h.start_date, h.target_minutes, h.reminder_time, h.reminder_enabled, h.status, h.category_id, h.created_at, h.updated_at';
const sortColumns = { name: 'h.name', created: 'h.created_at', start_date: 'h.start_date', status: 'h.status' };

function validateHabit(body) {
  if (!body.name || typeof body.name !== 'string' || !body.name.trim()) {
    throw createError('Habit name is required');
  }
  if (body.start_date && !isValidDate(body.start_date)) throw createError('start_date must be a valid YYYY-MM-DD date');
  if (body.target_minutes != null && (!Number.isInteger(body.target_minutes) || body.target_minutes < 1)) {
    throw createError('target_minutes must be a positive integer');
  }
  if (body.reminder_time != null && body.reminder_time !== ''
    && (typeof body.reminder_time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(body.reminder_time))) {
    throw createError('reminder_time must be a valid time');
  }
  if (body.reminder_enabled != null && typeof body.reminder_enabled !== 'boolean') {
    throw createError('reminder_enabled must be a boolean');
  }
  if (body.status && !['active', 'paused', 'archived'].includes(body.status)) {
    throw createError('status must be active, paused, or archived');
  }
  const reminderTime = body.reminder_time || null;
  const reminderEnabled = body.reminder_enabled ?? Boolean(reminderTime);
  if (reminderEnabled && !reminderTime) throw createError('A reminder time is required when reminders are enabled');
  return {
    name: body.name.trim(),
    description: body.description || null,
    category_id: body.category_id || null,
    icon: body.icon || 'sparkles',
    color: body.color || '#10b981',
    start_date: body.start_date,
    target_minutes: body.target_minutes || null,
    reminder_time: reminderTime,
    reminder_enabled: reminderEnabled,
    status: body.status || 'active',
  };
}

export async function listHabits(req, res, next) {
  try {
    const settings = await getUserSettings(pool, req.userId);
    const today = getTodayInTimezone(settings.timezone);
    const conditions = ['h.user_id = $1'];
    const values = [req.userId];
    if (req.query.status) {
      values.push(req.query.status);
      conditions.push(`h.status = $${values.length}`);
    }
    if (req.query.category) {
      values.push(req.query.category);
      conditions.push(`h.category_id = $${values.length}`);
    }
    if (req.query.search) {
      values.push(`%${req.query.search}%`);
      conditions.push(`(h.name ILIKE $${values.length} OR COALESCE(h.description, '') ILIKE $${values.length})`);
    }
    const sort = sortColumns[req.query.sort] || 'h.created_at';
    const direction = req.query.order === 'asc' ? 'ASC' : 'DESC';
    const { rows } = await pool.query(
      `SELECT ${habitColumns}, c.name AS category_name, c.color AS category_color, c.icon AS category_icon,
        s.schedule_type, s.weekdays, s.effective_to,
        CASE WHEN s.effective_to IS NULL THEN NULL ELSE s.effective_to - h.start_date + 1 END AS duration_days,
        (s.effective_to IS NOT NULL AND s.effective_to < $${values.length + 1}) AS duration_ended
       FROM habits h
       LEFT JOIN categories c ON c.id = h.category_id
       LEFT JOIN LATERAL (
         SELECT schedule_type, weekdays, effective_to FROM habit_schedules
         WHERE habit_id = h.id
         ORDER BY effective_from DESC
         LIMIT 1
       ) s ON true
       WHERE ${conditions.join(' AND ')}
       ORDER BY ${sort} ${direction}`,
      [...values, today],
    );
    res.json({ habits: rows });
  } catch (error) {
    next(error);
  }
}

export async function getHabit(req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT ${habitColumns}, c.name AS category_name, c.color AS category_color, c.icon AS category_icon,
        s.schedule_type, s.weekdays, s.effective_from, s.effective_to
       FROM habits h LEFT JOIN categories c ON c.id = h.category_id
       LEFT JOIN LATERAL (
         SELECT schedule_type, weekdays, effective_from, effective_to FROM habit_schedules
         WHERE habit_id = h.id ORDER BY effective_from DESC LIMIT 1
       ) s ON true WHERE h.id = $1 AND h.user_id = $2`,
      [req.params.id, req.userId],
    );
    if (!rows[0]) throw createError('Habit not found', 404, 'NOT_FOUND');
    res.json({ habit: rows[0] });
  } catch (error) {
    next(error);
  }
}

export async function createHabit(req, res, next) {
  let client;
  let transactionStarted = false;
  try {
    client = await pool.connect();
    const fields = validateHabit(req.body);
    const schedule = validateSchedule(req.body);
    const settings = await getUserSettings(client, req.userId);
    const today = getTodayInTimezone(settings.timezone);
    const startDate = fields.start_date || today;
    const durationDays = req.body.duration_days ?? null;
    const effectiveTo = getHabitEndDate(startDate, durationDays);
    await client.query('BEGIN');
    transactionStarted = true;
    if (fields.category_id) {
      const category = await client.query('SELECT id FROM categories WHERE id = $1 AND user_id = $2', [fields.category_id, req.userId]);
      if (!category.rows[0]) throw createError('Category not found', 404, 'NOT_FOUND');
    }
    const { rows } = await client.query(
      `INSERT INTO habits (user_id, category_id, name, description, icon, color, start_date, target_minutes, reminder_time, reminder_enabled, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *`,
      [req.userId, fields.category_id, fields.name, fields.description, fields.icon, fields.color, startDate, fields.target_minutes,
        fields.reminder_time, fields.reminder_enabled, fields.status],
    );
    await client.query(
      'INSERT INTO habit_schedules (habit_id, schedule_type, weekdays, effective_from, effective_to) VALUES ($1, $2, $3, $4, $5)',
      [rows[0].id, schedule.schedule_type, schedule.weekdays, startDate, effectiveTo],
    );
    await client.query('COMMIT');
    transactionStarted = false;
    res.status(201).json({
      habit: {
        ...rows[0],
        schedule_type: schedule.schedule_type,
        weekdays: schedule.weekdays,
        effective_to: effectiveTo,
        duration_days: durationDays ?? null,
      },
    });
  } catch (error) {
    if (client && transactionStarted) await client.query('ROLLBACK');
    next(error);
  } finally {
    if (client) client.release();
  }
}

export async function updateHabit(req, res, next) {
  let client;
  let transactionStarted = false;
  try {
    client = await pool.connect();
    const fields = validateHabit({ ...req.body, name: req.body.name });
    const settings = await getUserSettings(client, req.userId);
    const today = getTodayInTimezone(settings.timezone);
    const current = await client.query(
      `SELECT ${habitColumns} FROM habits h WHERE h.id = $1 AND h.user_id = $2`,
      [req.params.id, req.userId],
    );
    if (!current.rows[0]) throw createError('Habit not found', 404, 'NOT_FOUND');

    await client.query('BEGIN');
    transactionStarted = true;
    if (fields.category_id) {
      const category = await client.query('SELECT id FROM categories WHERE id = $1 AND user_id = $2', [fields.category_id, req.userId]);
      if (!category.rows[0]) throw createError('Category not found', 404, 'NOT_FOUND');
    }
    const { rows } = await client.query(
      `UPDATE habits SET category_id = $1, name = $2, description = $3, icon = $4, color = $5,
       start_date = $6, target_minutes = $7, reminder_time = $8, reminder_enabled = $9,
       status = $10, updated_at = NOW()
       WHERE id = $11 AND user_id = $12 RETURNING *`,
      [fields.category_id, fields.name, fields.description, fields.icon, fields.color, fields.start_date || current.rows[0].start_date,
        fields.target_minutes, fields.reminder_time, fields.reminder_enabled, fields.status, req.params.id, req.userId],
    );
    let responseSchedule;
    if (req.body.schedule_type || req.body.weekdays) {
      const schedule = validateSchedule(req.body);
      const currentSchedule = await client.query(
        'SELECT schedule_type, weekdays FROM habit_schedules WHERE habit_id = $1 ORDER BY effective_from DESC LIMIT 1',
        [req.params.id],
      );
      const existing = currentSchedule.rows[0];
      const unchanged = existing
        && existing.schedule_type === schedule.schedule_type
        && existing.weekdays.length === schedule.weekdays.length
        && existing.weekdays.every((day, index) => day === schedule.weekdays[index]);
      if (!unchanged) await applySchedule(client, req.params.id, schedule, today);
      responseSchedule = schedule;
    }
    await client.query('COMMIT');
    transactionStarted = false;
    res.json({ habit: { ...rows[0], ...(responseSchedule || {}) } });
  } catch (error) {
    if (client && transactionStarted) await client.query('ROLLBACK');
    next(error);
  } finally {
    if (client) client.release();
  }
}

export async function deleteHabit(req, res, next) {
  try {
    const { rowCount } = await pool.query('DELETE FROM habits WHERE id = $1 AND user_id = $2', [req.params.id, req.userId]);
    if (!rowCount) throw createError('Habit not found', 404, 'NOT_FOUND');
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}

export async function updateHabitStatus(req, res, next) {
  try {
    const { status } = req.body;
    if (!['active', 'paused', 'archived'].includes(status)) throw createError('status must be active, paused, or archived');
    const { rows } = await pool.query(
      'UPDATE habits SET status = $1, updated_at = NOW() WHERE id = $2 AND user_id = $3 RETURNING *',
      [status, req.params.id, req.userId],
    );
    if (!rows[0]) throw createError('Habit not found', 404, 'NOT_FOUND');
    res.json({ habit: rows[0] });
  } catch (error) {
    next(error);
  }
}

export async function setCompletion(req, res, next) {
  try {
    const { date } = req.params;
    if (!isValidDate(date)) throw createError('Completion date must be a valid YYYY-MM-DD date');
    const habit = await pool.query(
      `SELECT h.id FROM habits h
       JOIN LATERAL (
         SELECT weekdays FROM habit_schedules hs
         WHERE hs.habit_id = h.id AND hs.effective_from <= $3
           AND (hs.effective_to IS NULL OR hs.effective_to >= $3)
         ORDER BY hs.effective_from DESC LIMIT 1
       ) s ON EXTRACT(DOW FROM $3::date) = ANY(s.weekdays)
       WHERE h.id = $1 AND h.user_id = $2 AND h.status = 'active' AND h.start_date <= $3`,
      [req.params.id, req.userId, date],
    );
    if (!habit.rows[0]) throw createError('Habit not found', 404, 'NOT_FOUND');
    const { duration_minutes, note } = req.body || {};
    if (duration_minutes != null && (!Number.isInteger(duration_minutes) || duration_minutes < 0)) {
      throw createError('duration_minutes must be a non-negative integer');
    }
    const { rows } = await pool.query(
      `INSERT INTO habit_completions (habit_id, completed_on, duration_minutes, note)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (habit_id, completed_on) DO NOTHING
       RETURNING id, habit_id, completed_on, duration_minutes, note`,
      [req.params.id, date, duration_minutes || null, note || null],
    );
    if (rows[0]) return res.status(201).json({ completion: rows[0] });
    const existing = await pool.query(
      'SELECT id, habit_id, completed_on, duration_minutes, note FROM habit_completions WHERE habit_id = $1 AND completed_on = $2',
      [req.params.id, date],
    );
    res.json({ completion: existing.rows[0] });
  } catch (error) {
    next(error);
  }
}

export async function undoCompletion(req, res, next) {
  try {
    if (!isValidDate(req.params.date)) throw createError('Completion date must be a valid YYYY-MM-DD date');
    const { rowCount } = await pool.query(
      `DELETE FROM habit_completions hc USING habits h
       WHERE hc.habit_id = h.id AND h.user_id = $1 AND hc.habit_id = $2 AND hc.completed_on = $3`,
      [req.userId, req.params.id, req.params.date],
    );
    if (!rowCount) throw createError('Completion not found', 404, 'NOT_FOUND');
    res.status(204).end();
  } catch (error) {
    next(error);
  }
}
