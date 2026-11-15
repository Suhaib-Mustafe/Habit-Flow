import { addDays, isScheduleDay } from '../utils/date.js';

export function validateSchedule(input) {
  const scheduleType = input.schedule_type || 'custom';
  const validTypes = ['daily', 'weekdays', 'custom'];
  const weekdays = scheduleType === 'daily'
    ? [0, 1, 2, 3, 4, 5, 6]
    : scheduleType === 'weekdays'
      ? [1, 2, 3, 4, 5]
      : input.weekdays;

  if (!validTypes.includes(scheduleType)) throw Object.assign(new Error('Invalid schedule type'), { status: 400 });
  if (!Array.isArray(weekdays) || weekdays.length < 1 || weekdays.length > 7
    || weekdays.some((day) => !Number.isInteger(day) || day < 0 || day > 6)
    || new Set(weekdays).size !== weekdays.length) {
    throw Object.assign(new Error('Choose one or more valid weekdays (0-6)'), { status: 400 });
  }
  return { schedule_type: scheduleType, weekdays: [...weekdays].sort((a, b) => a - b) };
}

export async function applySchedule(client, habitId, schedule, today) {
  const current = await client.query(
    'SELECT id, effective_from, effective_to FROM habit_schedules WHERE habit_id = $1 ORDER BY effective_from DESC LIMIT 1',
    [habitId],
  );
  const existing = current.rows[0];
  if (existing?.effective_to && existing.effective_to < today) {
    throw Object.assign(new Error('This habit duration has ended, so its schedule cannot be changed.'), {
      status: 409,
      code: 'DURATION_ENDED',
    });
  }
  if (existing?.effective_from > today) {
    await client.query(
      'UPDATE habit_schedules SET schedule_type = $1, weekdays = $2 WHERE id = $3',
      [schedule.schedule_type, schedule.weekdays, existing.id],
    );
    return;
  }
  if (current.rows[0]?.effective_from === today) {
    await client.query(
      'UPDATE habit_schedules SET schedule_type = $1, weekdays = $2 WHERE id = $3',
      [schedule.schedule_type, schedule.weekdays, current.rows[0].id],
    );
    return;
  }
  if (current.rows[0]) {
    await client.query(
      'UPDATE habit_schedules SET effective_to = $1 WHERE id = $2',
      [addDays(today, -1), current.rows[0].id],
    );
  }
  await client.query(
    'INSERT INTO habit_schedules (habit_id, schedule_type, weekdays, effective_from, effective_to) VALUES ($1, $2, $3, $4, $5)',
    [habitId, schedule.schedule_type, schedule.weekdays, today, current.rows[0]?.effective_to || null],
  );
}

export function scheduledOn(schedule, date) {
  return isScheduleDay(schedule, date);
}
