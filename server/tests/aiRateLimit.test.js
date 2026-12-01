import test from 'node:test';
import assert from 'node:assert/strict';
import { aiRateLimit } from '../src/middleware/aiRateLimit.js';

test('AI rate limit permits ten requests per user and IP in a minute', () => {
  const req = { userId: 'rate-limit-test-user', ip: '192.0.2.15' };
  let continued = 0;
  let limitedError;
  for (let index = 0; index < 10; index += 1) {
    aiRateLimit(req, {}, (error) => {
      assert.equal(error, undefined);
      continued += 1;
    });
  }
  aiRateLimit(req, {}, (error) => { limitedError = error; });

  assert.equal(continued, 10);
  assert.equal(limitedError.status, 429);
  assert.equal(limitedError.code, 'AI_RATE_LIMITED');
});
