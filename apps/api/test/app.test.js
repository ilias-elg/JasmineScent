import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { readEnv } from '../src/config/env.js';
import { startMemoryMongo } from '../src/config/memoryDb.js';
import { sanitizeBody } from '../src/middleware/sanitize.js';

let mongo;
let server;
let base;

before(async () => {
  process.env.NODE_ENV = 'test';
  mongo = await startMemoryMongo();
  await connectDb(mongo.uri);
  server = createApp(readEnv({ NODE_ENV: 'test' })).listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.close();
  await disconnectDb();
  await mongo.stop();
});

test('health reports a connected database', async () => {
  const res = await fetch(`${base}/api/health`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'ok', database: 'connected' });
  assert.equal(res.headers.get('x-powered-by'), null);
  assert.ok(res.headers.get('content-security-policy'));
});

test('unknown routes and bad JSON return clean errors', async () => {
  const missing = await fetch(`${base}/api/nope`);
  assert.equal(missing.status, 404);
  assert.equal((await missing.json()).error.code, 'not_found');

  const bad = await fetch(`${base}/api/health`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: '{broken',
  });
  assert.equal(bad.status, 400);
});

test('CORS allows only the configured origins', async () => {
  const ok = await fetch(`${base}/api/health`, { headers: { origin: 'http://localhost:5173' } });
  assert.equal(ok.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  const no = await fetch(`${base}/api/health`, { headers: { origin: 'https://evil.example' } });
  assert.equal(no.headers.get('access-control-allow-origin'), null);
});

test('request bodies lose MongoDB operator keys', () => {
  const req = { body: { email: { $ne: null }, 'a.b': 1, list: [{ $where: 'x', ok: 1 }] } };
  sanitizeBody(req, null, () => {});
  assert.deepEqual(req.body, { email: {}, list: [{ ok: 1 }] });
});

test('production refuses to start without secrets', () => {
  assert.throws(() => readEnv({ NODE_ENV: 'production' }), /MONGODB_URI.*JWT_SECRET/);
});
