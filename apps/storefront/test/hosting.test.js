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

test('catalog pages, filters and search work from the snapshot', async () => {
  const page = async (path, query = '') => {
    const res = await fetch(`${base}/ssr?__path=${path}${query}`);
    return [res.status, await res.text()];
  };
  for (const path of ['/fr/collections', '/fr/collections/parfums-femme', '/fr/produits/chanel-n-5']) {
    assert.equal((await page(path))[0], 200, path);
  }
  assert.equal((await page('/fr/produits/nope'))[0], 404);
  const api = async (query) => (await fetch(`${base}/ssr?__path=/api/products&${query}`)).json();
  assert.equal((await api('lang=fr')).total, 58);
  assert.equal((await api('brand=chanel&q=bleu')).total, 1);
  const cheap = (await api('sort=price_asc&available=true&limit=60')).items;
  assert.ok(cheap.length && cheap.every((p) => p.inStock));
  assert.ok(cheap[0].minPriceCents <= cheap.at(-1).minPriceCents);
});

test('the preview prices a basket but cannot save an order', async () => {
  const { items } = await (await fetch(`${base}/ssr?__path=/api/products&available=true`)).json();
  const variant = items[0].variants.find((v) => v.inStock);
  const body = JSON.stringify({ items: [{ productId: items[0].id, variantId: variant.id, quantity: 2 }] });
  const send = (path) => fetch(`${base}/ssr?__path=/api/${path}`, { method: 'POST', body });
  const quote = await (await send('cart/quote')).json();
  assert.equal(quote.subtotalCents, variant.priceCents * 2);
  assert.equal(quote.totalCents, quote.subtotalCents + quote.shippingCents);
  assert.equal((await send('orders')).status, 503);
});

test('the preview serves written pages and the sitemap', async () => {
  const page = await fetch(`${base}/ssr?__path=/fr/pages/about`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /À propos/);
  const sitemap = await (await fetch(`${base}/ssr?__path=/sitemap.xml`)).text();
  assert.match(sitemap, /\/fr\/pages\/about<\/loc>/);
});
