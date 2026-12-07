// The hosted preview: build the Vercel output and call its function the way the platform would.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';

const root = new URL('..', import.meta.url);
let server;
let base;

before(async () => {
  const env = { ...process.env, BACKEND_URL: '', NODE_ENV: 'production' };
  execFileSync(process.execPath, ['scripts/build-vercel.js'], { cwd: fileURLToPath(root), env });
  delete process.env.BACKEND_URL;
  const { default: handler } = await import(new URL('.vercel/output/functions/ssr.func/handler.js', root));
  server = createServer(handler).listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

test('renders pages without an API and asks not to be indexed', async () => {
  const res = await fetch(`${base}/ssr?__path=/fr`);
  const html = await res.text();
  assert.equal(res.status, 200);
  assert.match(res.headers.get('x-robots-tag'), /noindex/);
  assert.match(html, /Le parfum, à\s+votre mesure/);
  assert.match(html, /\/assets\/index-[\w-]+\.js/);
});

test('redirects /, answers 404 and serves the data the browser asks for', async () => {
  const redirect = await fetch(`${base}/ssr?__path=/`, { redirect: 'manual' });
  assert.deepEqual([redirect.status, redirect.headers.get('location')], [302, '/fr']);
  assert.equal((await fetch(`${base}/ssr?__path=/fr/nope`)).status, 404);
  const api = await fetch(`${base}/ssr?__path=/api/home&lang=fr`);
  const home = await api.json();
  assert.equal(home.sections[0].type, 'hero');
  assert.match(home.sections[0].image.url, /^https:\/\/cdn\.shopify\.com\//);
  const post = await fetch(`${base}/ssr?__path=/api/newsletter`, { method: 'POST' });
  assert.equal((await post.json()).error.code, 'preview');
});
