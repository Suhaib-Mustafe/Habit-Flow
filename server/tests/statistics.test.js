import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateStreaks, calculateTrend, percent, summarizeByDate } from '../src/services/statisticsService.js';

test('daily summaries count only scheduled records and never mark today as missed', () => {
  const records = [
    { date: '2026-11-24', completion_id: null },
    { date: '2026-11-25', completion_id: null },
  ];
  const result = summarizeByDate(records, ['2026-11-23', '2026-11-24', '2026-11-25'], '2026-11-25');

  assert.deepEqual(result.get('2026-11-23'), { scheduled: 0, completed: 0, missed: 0 });
  assert.deepEqual(result.get('2026-11-24'), { scheduled: 1, completed: 0, missed: 1 });
  assert.deepEqual(result.get('2026-11-25'), { scheduled: 1, completed: 0, missed: 0 });
});

test('streaks ignore unscheduled days and leave an incomplete current day out of the run', () => {
  const records = [
    { date: '2026-11-21', completion_id: 'a' },
    { date: '2026-11-23', completion_id: 'b' },
    { date: '2026-11-25', completion_id: null },
  ];

  assert.deepEqual(calculateStreaks(records, '2026-11-21', '2026-11-25'), { current: 2, best: 2 });
});

test('habit trends compare both halves and require enough scheduled records', () => {
  const records = [
    { date: '2026-11-01', completion_id: null },
    { date: '2026-11-02', completion_id: null },
    { date: '2026-11-03', completion_id: 'a' },
    { date: '2026-11-04', completion_id: 'b' },
  ];

  assert.deepEqual(calculateTrend(records, '2026-11-01', '2026-11-04'), { direction: 'improving', change: 100 });
  assert.deepEqual(calculateTrend(records.slice(0, 3), '2026-11-01', '2026-11-04'), { direction: 'stable', change: null });
  assert.equal(percent(0, 0), 0);
});
