import { pool } from '../db/pool.js';

export async function getScheduledRecords(userId, from, to, client = pool) {
  const { rows } = await client.query(
    `SELECT d.day_value::date AS date, h.id AS habit_id, h.name, h.icon, h.color, h.target_minutes,
        h.reminder_time::text AS reminder_time, h.reminder_enabled,
        c.name AS category_name, c.color AS category_color, hc.id AS completion_id,
        hc.duration_minutes, hc.note
     FROM generate_series($2::date, $3::date, interval '1 day') AS d(day_value)
     JOIN habits h ON h.user_id = $1 AND h.status = 'active' AND h.start_date <= d.day_value::date
     JOIN LATERAL (
       SELECT hs.schedule_type, hs.weekdays
       FROM habit_schedules hs
       WHERE hs.habit_id = h.id AND hs.effective_from <= d.day_value::date
         AND (hs.effective_to IS NULL OR hs.effective_to >= d.day_value::date)
       ORDER BY hs.effective_from DESC LIMIT 1
     ) s ON EXTRACT(DOW FROM d.day_value) = ANY(s.weekdays)
     LEFT JOIN categories c ON c.id = h.category_id
     LEFT JOIN habit_completions hc ON hc.habit_id = h.id AND hc.completed_on = d.day_value::date
     ORDER BY d.day_value, h.created_at`,
    [userId, from, to],
  );
  return rows;
}

export function summarizeScheduledRecords(records, dates) {
  const byDate = new Map(dates.map((date) => [date, []]));
  for (const record of records) {
    const habits = byDate.get(record.date);
    if (habits) habits.push(record);
  }
  return byDate;
}
