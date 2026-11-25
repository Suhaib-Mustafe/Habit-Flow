import { pool } from '../db/pool.js';
import { createError } from '../middleware/errors.js';
import { addDays, dateRange, getTodayInTimezone, isValidDate, weekdayForDate } from '../utils/date.js';
import { getUserSettings } from '../services/settingsService.js';
import { getScheduledRecords } from '../services/habitDayService.js';
import { calculateStreaks, calculateTrend, percent, summarizeByDate } from '../services/statisticsService.js';

const weekdayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function startOfWeek(date, weekStart) {
  return addDays(date, -((weekdayForDate(date) - weekStart + 7) % 7));
}

function series(records, dates, periodKey, today) {
  const groups = new Map();
  for (const date of dates) {
    const key = periodKey(date);
    if (!groups.has(key)) groups.set(key, { period: key, scheduled: 0, completed: 0, missed: 0 });
  }
  for (const record of records) {
    const value = groups.get(periodKey(record.date));
    if (value) {
      value.scheduled += 1;
      if (record.completion_id) value.completed += 1;
      else if (record.date < today) value.missed += 1;
    }
  }
  return [...groups.values()].filter((item) => item.scheduled > 0).map((item) => ({
    ...item,
    rate: percent(item.completed, item.scheduled),
  }));
}

function comparison(records, today) {
  const scheduled = records.length;
  const completed = records.filter((record) => record.completion_id).length;
  const missed = records.filter((record) => record.date < today && !record.completion_id).length;
  return { scheduled, completed, missed, rate: percent(completed, scheduled) };
}

export async function getStats(req, res, next) {
  try {
    const settings = await getUserSettings(pool, req.userId);
    const today = getTodayInTimezone(settings.timezone);
    const to = req.query.to || today;
    const allTime = req.query.all === 'true';
    const activeResult = await pool.query(
      `SELECT h.id, h.name, h.icon, h.color, h.start_date,
        EXISTS (
          SELECT 1 FROM habit_schedules hs
          WHERE hs.habit_id = h.id AND hs.effective_from <= $2
            AND (hs.effective_to IS NULL OR hs.effective_to >= $2)
        ) AS has_current_schedule
       FROM habits h WHERE h.user_id = $1 AND h.status = 'active' ORDER BY h.created_at`,
      [req.userId, today],
    );
    const earliest = activeResult.rows.reduce(
      (value, habit) => (habit.start_date < value ? habit.start_date : value),
      today,
    );
    const from = allTime ? earliest : req.query.from || addDays(to, -29);
    if (!isValidDate(from) || !isValidDate(to) || from > to) throw createError('from and to must be valid dates with from <= to');
    const rangeLength = dateRange(from, to).length;
    if (rangeLength > (allTime ? 36525 : 740)) {
      throw createError(`Statistics range cannot exceed ${allTime ? '100 years' : '740 days'}`);
    }
    const recordsTo = to < today ? to : today;
    const dates = from <= recordsTo ? dateRange(from, recordsTo) : [];
    const selected = dates.length ? await getScheduledRecords(req.userId, from, recordsTo) : [];
    const scheduledTotal = selected.length;
    const completedTotal = selected.filter((item) => item.completion_id).length;
    const missedTotal = selected.filter((item) => item.date < today && !item.completion_id).length;

    const historyFrom = earliest < today ? earliest : today;
    const history = activeResult.rows.length ? await getScheduledRecords(req.userId, historyFrom, today) : [];
    const streak = calculateStreaks(history, historyFrom, today);
    const previousFrom = addDays(from, -rangeLength);
    const previousTo = addDays(from, -1);
    const previousRecords = !allTime && dates.length && previousTo <= today
      ? await getScheduledRecords(req.userId, previousFrom, previousTo < today ? previousTo : today)
      : [];
    const currentPeriod = comparison(selected, today);
    const previousPeriod = comparison(previousRecords, today);

    const byHabit = new Map();
    for (const habit of activeResult.rows) {
      byHabit.set(habit.id, {
        id: habit.id,
        name: habit.name,
        color: habit.color,
        icon: habit.icon,
        scheduled: 0,
        completed: 0,
        occurrences: [],
      });
    }
    for (const record of selected) {
      const habit = byHabit.get(record.habit_id);
      if (!habit) continue;
      habit.scheduled += 1;
      if (record.completion_id) habit.completed += 1;
      habit.occurrences.push({ date: record.date, completed: Boolean(record.completion_id) });
    }
    const performance = [...byHabit.values()].map((habit) => {
      const habitHistory = history.filter((record) => record.habit_id === habit.id);
      const streak = calculateStreaks(habitHistory, historyFrom, today);
      const missedOccurrences = habit.occurrences
        .filter((occurrence) => occurrence.date < today && !occurrence.completed);
      const missedDates = missedOccurrences
        .map((occurrence) => occurrence.date)
        .sort((a, b) => b.localeCompare(a))
        .slice(0, 5);
      const trend = calculateTrend(habit.occurrences, from, recordsTo);
      return {
        ...habit,
        missed: missedOccurrences.length,
        rate: percent(habit.completed, habit.scheduled),
        currentStreak: streak.current,
        bestStreak: streak.best,
        trend: trend.direction,
        trendChange: trend.change,
        missedDates,
      };
    });
    const daily = summarizeByDate(selected, dates, today);
    const heatmap = dates.map((date) => {
      const value = daily.get(date);
      return { date, ...value, rate: percent(value.completed, value.scheduled), isRestDay: !value.scheduled };
    });
    const weekly = series(selected, dates, (date) => startOfWeek(date, settings.week_start), today);
    const monthly = series(selected, dates, (date) => date.slice(0, 7), today);
    const weekdayTotals = new Map(weekdayNames.map((name) => [name, { day: name, scheduled: 0, completed: 0, missed: 0 }]));
    for (const record of selected) {
      const value = weekdayTotals.get(weekdayNames[weekdayForDate(record.date)]);
      value.scheduled += 1;
      if (record.completion_id) value.completed += 1;
      else if (record.date < today) value.missed += 1;
    }
    const weekdayStats = [...weekdayTotals.values()]
      .map((item) => ({ ...item, rate: percent(item.completed, item.scheduled) }));
    const sufficientWeekdays = weekdayStats.filter((item) => item.scheduled >= 3);
    const weekdayByRate = [...sufficientWeekdays].sort((a, b) => b.rate - a.rate);
    const weekdayByMisses = [...weekdayStats].filter((item) => item.missed > 0).sort((a, b) => b.missed - a.missed);
    const highestMissedDates = heatmap.filter((day) => day.missed > 0)
      .sort((a, b) => b.missed - a.missed || b.date.localeCompare(a.date))
      .slice(0, 3);
    const sortedHabits = [...performance].filter((habit) => habit.scheduled >= 3).sort((a, b) => b.rate - a.rate);
    const currentWeekly = weekly[weekly.length - 1] || null;
    const previousWeekly = weekly[weekly.length - 2] || null;
    const currentMonthly = monthly[monthly.length - 1] || null;
    const previousMonthly = monthly[monthly.length - 2] || null;
    res.json({
      from,
      to,
      today,
      completionRate: percent(completedTotal, scheduledTotal),
      activeHabits: activeResult.rows.filter((habit) => habit.start_date <= today && habit.has_current_schedule).length,
      totals: {
        scheduled: scheduledTotal,
        completed: completedTotal,
        missed: missedTotal,
        remaining: scheduledTotal - completedTotal - missedTotal,
      },
      currentStreak: streak.current,
      bestStreak: streak.best,
      comparison: {
        current: currentPeriod,
        previous: allTime ? null : previousPeriod,
        change: allTime ? null : currentPeriod.rate - previousPeriod.rate,
      },
      weeklySummary: {
        current: currentWeekly,
        previous: previousWeekly,
        change: currentWeekly && previousWeekly ? currentWeekly.rate - previousWeekly.rate : null,
      },
      monthlySummary: {
        current: currentMonthly,
        previous: previousMonthly,
        change: currentMonthly && previousMonthly ? currentMonthly.rate - previousMonthly.rate : null,
      },
      weekly,
      monthly,
      habits: performance,
      patterns: {
        bestWeekday: weekdayByRate[0] || null,
        worstWeekday: weekdayByRate.length > 1 ? weekdayByRate[weekdayByRate.length - 1] : null,
        highestMissedDays: weekdayByMisses.slice(0, 3),
        highestMissedDates,
        mostConsistentHabit: sortedHabits[0] || null,
        leastConsistentHabit: sortedHabits.length > 1 ? sortedHabits[sortedHabits.length - 1] : null,
      },
      heatmap,
    });
  } catch (error) {
    next(error);
  }
}
