import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';

process.env.DATABASE_URL ||= 'postgresql://test:test@localhost:5432/test';
process.env.CLIENT_ORIGIN = 'https://configured.example/';
const { createApp } = await import('../src/app.js');

test('CORS allows the deployed client and supports preflight without credentials', async (t) => {
  const server = createApp('test-user').listen(0);
  await once(server, 'listening');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));

  const address = server.address();
  const url = `http://127.0.0.1:${address.port}/api/settings`;
  for (const origin of ['https://habit-flow-roan-one.vercel.app', 'https://configured.example']) {
    const response = await fetch(url, {
      method: 'OPTIONS',
      headers: {
        Origin: origin,
        'Access-Control-Request-Method': 'PUT',
        'Access-Control-Request-Headers': 'content-type',
      },
    });

    assert.equal(response.status, 204);
    assert.equal(response.headers.get('access-control-allow-origin'), origin);
    assert.ok(response.headers.get('access-control-allow-methods').includes('PUT'));
    assert.ok(response.headers.get('access-control-allow-headers').includes('content-type'));
    assert.equal(response.headers.get('access-control-allow-credentials'), null);
  }
});
