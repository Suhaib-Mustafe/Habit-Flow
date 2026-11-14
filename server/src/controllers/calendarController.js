import { pool } from '../db/pool.js';
import { createError } from '../middleware/errors.js';
import { getTodayInTimezone, isValidDate, dateRange } from '../utils/date.js';
import { getUserSettings } from '../services/settingsService.js';
import { getScheduledRecords, summarizeScheduledRecords } from '../services/habitDayService.js';

export async function getCalendar(req, res, next) {
  try {
    const settings = await getUserSettings(pool, req.userId);
    const today = getTodayInTimezone(settings.timezone);
    const from = req.query.from || today;
    const to = req.query.to || today;
    if (!isValidDate(from) || !isValidDate(to) || from > to) throw createError('from and to must be valid dates with from <= to');
    const dates = dateRange(from, to);
    if (dates.length > 740) throw createError('Calendar range cannot exceed 740 days');
    const rows = await getScheduledRecords(req.userId, from, to);
    const byDate = summarizeScheduledRecords(rows, dates);
    const days = dates.map((date) => {
      const habits = byDate.get(date);
      const completedIds = habits.filter((habit) => habit.completion_id).map((habit) => habit.habit_id);
      const missedIds = date < today
        ? habits.filter((habit) => !habit.completion_id).map((habit) => habit.habit_id)
        : [];
      return {
        date,
        habits: habits.map(({ habit_id, name, icon, color, completion_id }) => ({
          id: habit_id, name, icon, color, completed: Boolean(completion_id),
        })),
        completedIds,
        missedIds,
        isRestDay: habits.length === 0,
      };
    });
    res.json({ from, to, days });
  } catch (error) {
    next(error);
  }
}
