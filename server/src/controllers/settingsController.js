import { pool } from '../db/pool.js';
import { createError } from '../middleware/errors.js';
import { getUserSettings } from '../services/settingsService.js';

const formats = ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'];
const themes = ['light', 'dark', 'system'];

export async function getSettings(req, res, next) {
  try {
    res.json({ settings: await getUserSettings(pool, req.userId) });
  } catch (error) {
    next(error);
  }
}

export async function updateSettings(req, res, next) {
  try {
    const current = await getUserSettings(pool, req.userId);
    const settings = { ...current, ...req.body };
    if (!themes.includes(settings.theme)) throw createError('theme must be light, dark, or system');
    if (!Number.isInteger(settings.week_start) || settings.week_start < 0 || settings.week_start > 6) {
      throw createError('week_start must be an integer from 0 to 6');
    }
    if (!formats.includes(settings.date_format)) throw createError('Invalid date_format');
    if (typeof settings.notifications_enabled !== 'boolean' || typeof settings.daily_summary_enabled !== 'boolean') {
      throw createError('Notification settings must be boolean values');
    }
    if (typeof settings.timezone !== 'string' || !settings.timezone.trim()) throw createError('timezone is required');
    try {
      new Intl.DateTimeFormat('en', { timeZone: settings.timezone });
    } catch {
      throw createError('timezone must be a valid IANA timezone');
    }
    const { rows } = await pool.query(
      `INSERT INTO user_settings
       (user_id, theme, week_start, date_format, notifications_enabled, daily_summary_enabled, timezone, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
       ON CONFLICT (user_id) DO UPDATE SET theme = EXCLUDED.theme, week_start = EXCLUDED.week_start,
         date_format = EXCLUDED.date_format, notifications_enabled = EXCLUDED.notifications_enabled,
         daily_summary_enabled = EXCLUDED.daily_summary_enabled, timezone = EXCLUDED.timezone, updated_at = NOW()
       RETURNING theme, week_start, date_format, notifications_enabled, daily_summary_enabled, timezone`,
      [req.userId, settings.theme, settings.week_start, settings.date_format, settings.notifications_enabled,
        settings.daily_summary_enabled, settings.timezone],
    );
    res.json({ settings: rows[0] });
  } catch (error) {
    next(error);
  }
}
