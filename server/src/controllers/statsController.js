import { pool } from '../db/pool.js';
import { createError } from '../middleware/errors.js';
import { addDays, dateRange, getTodayInTimezone, isValidDate, weekdayForDate } from '../utils/date.js';
import { getUserSettings } from '../services/settingsService.js';
import { getScheduledRecords } from '../services/habitDayService.js';

function summarize(records, dates) {
  const grouped = new Map(dates.map((date) => [date, { scheduled: 0, completed: 0 }]));
  for (const record of records) {
    const value = grouped.get(record.date);
    if (value) {
      value.scheduled += 1;
      if (record.completion_id) value.completed += 1;
    }
  }
  return grouped;
}

function startOfWeek(date, weekStart) {
  return addDays(date, -((weekdayForDate(date) - weekStart + 7) % 7));
}

function percent(completed, scheduled) {
  return scheduled ? Math.round((completed / scheduled) * 100) : 0;
}

function streaks(records, from, today) {
  const daily = summarize(records, dateRange(from, today));
  let best = 0;
  let running = 0;
  for (const value of daily.values()) {
    if (!value.scheduled) continue;
    if (value.scheduled === value.completed) {
      running += 1;
      best = Math.max(best, running);
    } else {
      running = 0;
    }
  }

  let cursor = today;
  const todayStats = daily.get(today);
  if (todayStats?.scheduled && todayStats.scheduled !== todayStats.completed) cursor = addDays(today, -1);
  let current = 0;
  while (cursor >= from) {
    const value = daily.get(cursor);
    if (value?.scheduled) {
      if (value.scheduled !== value.completed) break;
      current += 1;
    }
    cursor = addDays(cursor, -1);
  }
  return { current, best };
}

function series(records, dates, periodKey) {
  const groups = new Map();
  for (const date of dates) {
    const key = periodKey(date);
    if (!groups.has(key)) groups.set(key, { period: key, scheduled: 0, completed: 0 });
  }
  for (const record of records) {
    const value = groups.get(periodKey(record.date));
    if (value) {
      value.scheduled += 1;
      if (record.completion_id) value.completed += 1;
    }
  }
  return [...groups.values()].map((item) => ({
    ...item,
    rate: percent(item.completed, item.scheduled),
  }));
}

export async function getStats(req, res, next) {
  try {
    const settings = await getUserSettings(pool, req.userId);
    const today = getTodayInTimezone(settings.timezone);
    const to = req.query.to || today;
    const from = req.query.from || addDays(to, -29);
    if (!isValidDate(from) || !isValidDate(to) || from > to) throw createError('from and to must be valid dates with from <= to');
    const dates = dateRange(from, to);
    if (dates.length > 740) throw createError('Statistics range cannot exceed 740 days');
    const recordsTo = to < today ? to : today;
    const selected = from <= recordsTo ? await getScheduledRecords(req.userId, from, recordsTo) : [];
    const scheduledTotal = selected.length;
    const completedTotal = selected.filter((item) => item.completion_id).length;
    const missedTotal = selected.filter((item) => item.date < today && !item.completion_id).length;

    const earliestResult = await pool.query(
      "SELECT MIN(start_date) AS earliest FROM habits WHERE user_id = $1 AND status = 'active' AND start_date <= $2",
      [req.userId, today],
    );
    const earliest = earliestResult.rows[0].earliest;
    const historyFrom = earliest || today;
    const history = earliest ? await getScheduledRecords(req.userId, historyFrom, today) : [];
    const streak = streaks(history, historyFrom, today);

    const byHabit = new Map();
    for (const record of selected) {
      if (!byHabit.has(record.habit_id)) {
        byHabit.set(record.habit_id, {
          id: record.habit_id,
          name: record.name,
          color: record.color,
          icon: record.icon,
          scheduled: 0,
          completed: 0,
        });
      }
      const habit = byHabit.get(record.habit_id);
      habit.scheduled += 1;
      if (record.completion_id) habit.completed += 1;
    }
    const performance = [...byHabit.values()].map((habit) => ({
      ...habit,
      rate: percent(habit.completed, habit.scheduled),
    }));
    const daily = summarize(selected, dates);
    const heatmap = dates.map((date) => {
      const value = daily.get(date);
      return { date, ...value, rate: percent(value.completed, value.scheduled), isRestDay: !value.scheduled };
    });
    const weekly = series(selected, dates, (date) => startOfWeek(date, settings.week_start));
    const monthly = series(selected, dates, (date) => date.slice(0, 7));
    res.json({
      from,
      to,
      completionRate: percent(completedTotal, scheduledTotal),
      totals: {
        scheduled: scheduledTotal,
        completed: completedTotal,
        missed: missedTotal,
        remaining: scheduledTotal - completedTotal - missedTotal,
      },
      currentStreak: streak.current,
      bestStreak: streak.best,
      weekly,
      monthly,
      habits: performance,
      heatmap,
    });
  } catch (error) {
    next(error);
  }
}
