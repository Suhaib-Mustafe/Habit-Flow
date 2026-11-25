import { addDays, dateRange } from '../utils/date.js';

export function percent(completed, scheduled) {
  return scheduled ? Math.round((completed / scheduled) * 100) : 0;
}

export function summarizeByDate(records, dates, today) {
  const grouped = new Map(dates.map((date) => [date, { scheduled: 0, completed: 0 }]));
  for (const record of records) {
    const value = grouped.get(record.date);
    if (value) {
      value.scheduled += 1;
      if (record.completion_id) value.completed += 1;
    }
  }
  for (const [date, value] of grouped) {
    value.missed = date < today ? value.scheduled - value.completed : 0;
  }
  return grouped;
}

export function calculateStreaks(records, from, today) {
  const daily = summarizeByDate(records, dateRange(from, today), today);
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

export function calculateTrend(records, from, to) {
  if (records.length < 4 || from >= to) return { direction: 'stable', change: null };
  const midpoint = addDays(from, Math.floor((dateRange(from, to).length - 1) / 2));
  const earlier = records.filter((record) => record.date <= midpoint);
  const later = records.filter((record) => record.date > midpoint);
  if (!earlier.length || !later.length) return { direction: 'stable', change: null };
  const change = percent(later.filter((item) => item.completion_id).length, later.length)
    - percent(earlier.filter((item) => item.completion_id).length, earlier.length);
  return {
    direction: change >= 5 ? 'improving' : change <= -5 ? 'declining' : 'stable',
    change,
  };
}
