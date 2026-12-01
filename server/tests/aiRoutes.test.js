import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';

process.env.DATABASE_URL ||= 'postgresql://test:test@localhost:5432/test';
const { createApp } = await import('../src/app.js');

test('AI endpoints reject invalid inputs before accessing habit data', async (t) => {
  const server = createApp('ai-validation-user').listen(0);
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  const baseUrl = `http://127.0.0.1:${server.address().port}/api/ai`;

  const originalError = console.error;
  console.error = () => {};
  try {
    const invalidChat = await fetch(`${baseUrl}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [] }),
    });
    assert.equal(invalidChat.status, 400);
    assert.equal((await invalidChat.json()).error.code, 'VALIDATION_ERROR');

    const invalidAnalyze = await fetch(`${baseUrl}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ progress: { completionRate: 100 } }),
    });
    assert.equal(invalidAnalyze.status, 400);

    const invalidWeekly = await fetch(`${baseUrl}/weekly-report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 'another-user' }),
    });
    assert.equal(invalidWeekly.status, 400);
  } finally {
    console.error = originalError;
  }
});
