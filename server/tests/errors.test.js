import test from 'node:test';
import assert from 'node:assert/strict';
import { errorHandler } from '../src/middleware/errors.js';

test('database connection timeouts return an actionable unavailable response', () => {
  const result = {};
  const response = {
    status(code) {
      result.status = code;
      return this;
    },
    json(payload) {
      result.payload = payload;
      return this;
    },
  };
  const originalError = console.error;
  console.error = () => {};
  try {
    errorHandler({ code: 'ETIMEDOUT' }, {}, response, () => {});
  } finally {
    console.error = originalError;
  }
  assert.equal(result.status, 503);
  assert.equal(result.payload.error.code, 'DATABASE_UNAVAILABLE');
  assert.match(result.payload.error.message, /Neon endpoint/);
});
