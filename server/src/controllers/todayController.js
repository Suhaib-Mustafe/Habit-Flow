import { pool } from '../db/pool.js';
import { createError } from '../middleware/errors.js';
import { getTodayInTimezone, isValidDate } from '../utils/date.js';
import { getUserSettings } from '../services/settingsService.js';
import { getScheduledRecords, summarizeScheduledRecords } from '../services/habitDayService.js';

export async function getToday(req, res, next) {
  try {
    const settings = await getUserSettings(pool, req.userId);
    const date = req.query.date || getTodayInTimezone(settings.timezone);
    if (!isValidDate(date)) throw createError('date must be a valid YYYY-MM-DD date');
    const records = await getScheduledRecords(req.userId, date, date);
    const habits = summarizeScheduledRecords(records, [date]).get(date).map((row) => ({
      id: row.habit_id,
      name: row.name,
      icon: row.icon,
      color: row.color,
      target_minutes: row.target_minutes,
      reminder_time: row.reminder_time,
      reminder_enabled: row.reminder_enabled,
      category_name: row.category_name,
      category_color: row.category_color,
      completed: Boolean(row.completion_id),
      completion: row.completion_id ? {
        id: row.completion_id,
        duration_minutes: row.duration_minutes,
        note: row.note,
      } : null,
    }));
    const completed = habits.filter((habit) => habit.completed).length;
    const total = habits.length;
    res.json({
      date,
      habits,
      totals: {
        total,
        completed,
        remaining: total - completed,
        percentage: total ? Math.round((completed / total) * 100) : 0,
      },
    });
  } catch (error) {
    next(error);
  }
}
