import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateCoachReply, summarizeHabitRecords, validateChatMessages, validateEmptyRequest,
} from '../src/services/aiCoachService.js';
import { getScheduledRecords } from '../src/services/habitDayService.js';

test('habit summaries distinguish overdue misses from an incomplete current day', () => {
  const summary = summarizeHabitRecords([
    { date: '2026-11-30', habit_id: 'a', name: 'Walk', completion_id: 'done' },
    { date: '2026-12-01', habit_id: 'a', name: 'Walk', completion_id: null },
    { date: '2026-11-30', habit_id: 'b', name: 'Read', completion_id: null },
  ], '2026-11-30', '2026-12-01', '2026-12-01');

  assert.deepEqual(summary.totals, { scheduled: 3, completed: 1, missed: 1, completionRate: 33 });
  assert.deepEqual(summary.habits.map(({ name, missed }) => [name, missed]), [['Walk', 0], ['Read', 1]]);
});

test('chat messages are bounded and alternate from user through a final user prompt', () => {
  assert.deepEqual(validateChatMessages({ messages: [
    { role: 'user', text: 'Help me make a plan.' },
    { role: 'assistant', text: 'Ready.' },
    { role: 'user', text: 'Can you make it smaller?' },
  ] }), [
    { role: 'user', text: 'Help me make a plan.' },
    { role: 'assistant', text: 'Ready.' },
    { role: 'user', text: 'Can you make it smaller?' },
  ]);
  assert.throws(() => validateChatMessages({ messages: [{ role: 'user', text: ' ' }] }), /1-2000 characters/);
  assert.throws(() => validateChatMessages({ messages: [{ role: 'assistant', text: 'Done' }] }), /start and end/);
  assert.throws(() => validateChatMessages({ messages: [{ role: 'assistant', text: 'Hi' }, { role: 'user', text: 'Help' }] }), /start and end/);
  assert.throws(() => validateChatMessages({ messages: [{ role: 'user', text: 'Hi' }, { role: 'user', text: 'Again' }] }), /alternate/);
  assert.throws(() => validateChatMessages({ messages: Array(13).fill({ role: 'user', text: 'Hi' }) }), /between 1 and 12/);
  assert.throws(() => validateEmptyRequest({ stats: { completed: 100 } }), /does not accept request data/);
});

test('habit records are fetched with the requesting user ID bound to the SQL query', async () => {
  let query;
  const db = {
    async query(sql, values) {
      query = { sql, values };
      return { rows: [] };
    },
  };
  await getScheduledRecords('private-user-id', '2026-11-25', '2026-12-01', db);

  assert.match(query.sql, /h\.user_id = \$1/);
  assert.equal(query.values[0], 'private-user-id');
});

test('Gemini requests include private habit context and return the generated text', async () => {
  const previousKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'test-key-not-a-real-secret';
  let requestUrl;
  let requestBody;
  try {
    const reply = await generateCoachReply({
      messages: [{ role: 'user', text: 'How can I improve?' }],
      context: { totals: { completionRate: 60 } },
      fetchImpl: async (url, options) => {
        requestUrl = url;
        requestBody = JSON.parse(options.body);
        return {
          ok: true,
          json: async () => ({ candidates: [{ content: { parts: [{ text: 'Try a smaller daily target.' }] } }] }),
        };
      },
    });
    assert.equal(reply, 'Try a smaller daily target.');
    assert.match(requestUrl, /models\/gemini-3\.8-flash:generateContent/);
    assert.equal(new URL(requestUrl).searchParams.get('key'), 'test-key-not-a-real-secret');
    assert.match(requestBody.systemInstruction.parts[0].text, /"completionRate":60/);
    assert.equal(requestBody.contents[0].role, 'user');
  } finally {
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousKey;
  }
});

test('Gemini configuration, invalid-key, and quota failures are explicit', async () => {
  const previousKey = process.env.GEMINI_API_KEY;
  const args = { messages: [{ role: 'user', text: 'Help' }], context: {} };
  try {
    delete process.env.GEMINI_API_KEY;
    await assert.rejects(generateCoachReply(args), { code: 'AI_NOT_CONFIGURED', status: 503 });

    process.env.GEMINI_API_KEY = 'invalid-test-key';
    await assert.rejects(generateCoachReply({
      ...args,
      fetchImpl: async () => ({ ok: false, status: 401 }),
    }), { code: 'AI_AUTHENTICATION_FAILED', status: 502 });
    await assert.rejects(generateCoachReply({
      ...args,
      fetchImpl: async () => ({ ok: false, status: 429 }),
    }), { code: 'AI_RATE_LIMITED', status: 429 });
    await assert.rejects(generateCoachReply({
      ...args,
      fetchImpl: async () => ({ ok: false, status: 400 }),
    }), { code: 'AI_REQUEST_REJECTED', status: 502 });
    await assert.rejects(generateCoachReply({
      ...args,
      fetchImpl: async () => ({ ok: false, status: 404 }),
    }), { code: 'AI_MODEL_UNAVAILABLE', status: 502 });
  } finally {
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousKey;
  }
});

test('Gemini timeouts return an explicit retryable error', async () => {
  const previousKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'test-key-not-a-real-secret';
  try {
    await assert.rejects(generateCoachReply({
      messages: [{ role: 'user', text: 'Help' }],
      context: {},
      fetchImpl: async () => {
        const error = new Error('Request aborted');
        error.name = 'AbortError';
        throw error;
      },
    }), {
      code: 'AI_TIMEOUT',
      status: 504,
      message: 'Gemini took too long to respond. Please try again.',
    });
  } finally {
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousKey;
  }
});
