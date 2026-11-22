import test from 'node:test';
import assert from 'node:assert/strict';
import { getReminderOccurrences, isReminderDue } from '../src/utils/reminderSchedule.js';

test('reminder occurrences use the account timezone and include a short missed-run grace window', () => {
  const occurrences = getReminderOccurrences(new Date('2026-11-22T06:02:30.000Z'), 'Africa/Mogadishu');
  assert.deepEqual(occurrences, [
    { date: '2026-11-22', time: '08:58' },
    { date: '2026-11-22', time: '08:59' },
    { date: '2026-11-22', time: '09:00' },
    { date: '2026-11-22', time: '09:01' },
    { date: '2026-11-22', time: '09:02' },
  ]);
});

test('reminder times follow daylight-saving transitions in the account timezone', () => {
  const springForward = getReminderOccurrences(
    new Date('2026-03-08T10:00:30.000Z'),
    'America/Los_Angeles',
  );
  assert.equal(springForward.some(({ time }) => time.startsWith('02:')), false);

  const fallBack = getReminderOccurrences(
    new Date('2026-11-01T09:30:30.000Z'),
    'America/Los_Angeles',
    70,
  );
  assert.equal(fallBack.filter(({ date, time }) => date === '2026-11-01' && time === '01:30').length, 1);
});

test('a due reminder must match its time, active schedule, and effective dates', () => {
  const habit = {
    status: 'active',
    reminder_enabled: true,
    reminder_time: '09:00:00',
    start_date: '2026-01-01',
    effective_from: '2026-11-01',
    effective_to: '2026-11-30',
    weekdays: [0, 3],
  };
  assert.equal(isReminderDue(habit, { date: '2026-11-22', time: '09:00' }), true);
  assert.equal(isReminderDue({ ...habit, reminder_enabled: false }, { date: '2026-11-22', time: '09:00' }), false);
  assert.equal(isReminderDue(habit, { date: '2026-11-23', time: '09:00' }), false);
  assert.equal(isReminderDue(habit, { date: '2026-11-22', time: '09:01' }), false);
  assert.equal(isReminderDue({ ...habit, status: 'paused' }, { date: '2026-11-22', time: '09:00' }), false);
  assert.equal(isReminderDue({ ...habit, start_date: '2026-11-23' }, { date: '2026-11-22', time: '09:00' }), false);
  assert.equal(isReminderDue({ ...habit, effective_to: '2026-11-21' }, { date: '2026-11-22', time: '09:00' }), false);
});
