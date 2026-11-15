import test from 'node:test';
import assert from 'node:assert/strict';
import { getHabitEndDate } from '../src/services/habitDurationService.js';

test('habit durations count the start date as day one', () => {
  assert.equal(getHabitEndDate('2026-02-25', 7), '2026-03-03');
  assert.equal(getHabitEndDate('2026-11-15', 30), '2026-12-14');
  assert.equal(getHabitEndDate('2026-11-15', 1), '2026-11-15');
  assert.equal(getHabitEndDate('2026-11-15', null), null);
});

test('habit durations reject invalid day counts and dates outside the supported range', () => {
  assert.throws(() => getHabitEndDate('2026-11-15', 0), { status: 400 });
  assert.throws(() => getHabitEndDate('2026-11-15', '7'), { status: 400 });
  assert.throws(() => getHabitEndDate('9999-12-31', 2), { status: 400 });
});
