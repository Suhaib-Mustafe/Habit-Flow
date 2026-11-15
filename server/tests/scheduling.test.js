import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, isScheduleDay, isValidDate, weekdayForDate } from '../src/utils/date.js';
import { applySchedule, validateSchedule } from '../src/services/scheduleService.js';

test('date helpers validate and increment calendar dates without UTC parsing', () => {
  assert.equal(isValidDate('2026-02-28'), true);
  assert.equal(isValidDate('2026-02-30'), false);
  assert.equal(addDays('2026-01-01', -1), '2025-12-31');
  assert.equal(weekdayForDate('2026-11-14'), 6);
});

test('Learn SQL-style weekday schedules treat unscheduled dates as rest days', () => {
  const schedule = { effective_from: '2026-11-01', effective_to: null, weekdays: [0, 1, 6] };
  assert.equal(isScheduleDay(schedule, '2026-11-14'), true);
  assert.equal(isScheduleDay(schedule, '2026-11-15'), true);
  assert.equal(isScheduleDay(schedule, '2026-11-16'), true);
  assert.equal(isScheduleDay(schedule, '2026-11-17'), false);
  assert.equal(isScheduleDay(schedule, '2026-11-20'), false);
  assert.equal(isScheduleDay(schedule, '2026-10-31'), false);
});

test('schedule validation rejects missing, duplicate, and out-of-range weekdays', () => {
  assert.deepEqual(validateSchedule({ schedule_type: 'daily' }), {
    schedule_type: 'daily', weekdays: [0, 1, 2, 3, 4, 5, 6],
  });
  assert.throws(() => validateSchedule({ schedule_type: 'custom', weekdays: [] }));
  assert.throws(() => validateSchedule({ schedule_type: 'custom', weekdays: [0, 0] }));
  assert.throws(() => validateSchedule({ schedule_type: 'custom', weekdays: [7] }));
});

test('same-day schedule edits update the existing row without violating its unique date', async () => {
  const statements = [];
  const client = {
    async query(sql, values) {
      statements.push({ sql, values });
      if (sql.startsWith('SELECT id')) return { rows: [{ id: 'existing', effective_from: '2026-11-14', effective_to: null }] };
      return { rows: [] };
    },
  };
  await applySchedule(client, 'habit-id', { schedule_type: 'custom', weekdays: [0, 6] }, '2026-11-14');
  assert.equal(statements.length, 2);
  assert.match(statements[1].sql, /^UPDATE habit_schedules/);
  assert.deepEqual(statements[1].values, ['custom', [0, 6], 'existing']);
});

test('schedule changes close the prior version yesterday and insert a new version today', async () => {
  const statements = [];
  const client = {
    async query(sql, values) {
      statements.push({ sql, values });
      if (sql.startsWith('SELECT id')) return { rows: [{ id: 'existing', effective_from: '2026-11-01', effective_to: null }] };
      return { rows: [] };
    },
  };
  await applySchedule(client, 'habit-id', { schedule_type: 'custom', weekdays: [1, 3] }, '2026-11-14');
  assert.equal(statements.length, 3);
  assert.equal(statements[1].values[0], '2026-11-13');
  assert.match(statements[2].sql, /^INSERT INTO habit_schedules/);
  assert.deepEqual(statements[2].values, ['habit-id', 'custom', [1, 3], '2026-11-14', null]);
});

test('schedule changes preserve a finite habit end date', async () => {
  const statements = [];
  const client = {
    async query(sql, values) {
      statements.push({ sql, values });
      if (sql.startsWith('SELECT id')) {
        return { rows: [{ id: 'existing', effective_from: '2026-11-01', effective_to: '2026-11-30' }] };
      }
      return { rows: [] };
    },
  };
  await applySchedule(client, 'habit-id', { schedule_type: 'custom', weekdays: [1, 3] }, '2026-11-14');
  assert.deepEqual(statements[2].values, ['habit-id', 'custom', [1, 3], '2026-11-14', '2026-11-30']);
});

test('expired habits cannot be extended by editing their schedule', async () => {
  const client = {
    async query(sql) {
      if (sql.startsWith('SELECT id')) {
        return { rows: [{ id: 'existing', effective_from: '2026-11-01', effective_to: '2026-11-07' }] };
      }
      return { rows: [] };
    },
  };
  await assert.rejects(
    applySchedule(client, 'habit-id', { schedule_type: 'custom', weekdays: [1] }, '2026-11-14'),
    { status: 409, code: 'DURATION_ENDED' },
  );
});
