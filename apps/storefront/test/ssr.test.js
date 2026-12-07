// Renders the built storefront against a real API, and reads the HTML the way a crawler would.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../../api/src/app.js';
import { connectDb, disconnectDb } from '../../api/src/config/db.js';
import { readEnv } from '../../api/src/config/env.js';
import { startMemoryMongo } from '../../api/src/config/memoryDb.js';
import { Content } from '../../api/src/models/index.js';
import { loadCatalog } from '../../api/src/services/catalog/loadCatalog.js';
import { seedDatabase } from '../../api/src/services/catalog/seedDatabase.js';

let mongo;
let api;
let site;
let base;

before(async () => {
  process.env.NODE_ENV = 'test';
  mongo = await startMemoryMongo();
  await connectDb(mongo.uri);
  await seedDatabase(await loadCatalog());
  api = createApp(readEnv({ NODE_ENV: 'test' })).listen(0);
  // Set before the server bundle is imported: it reads the address when it loads.
  process.env.BACKEND_URL = `http://127.0.0.1:${api.address().port}`;
  const { createServer } = await import('../server.js');
  site = (await createServer({ prod: true })).listen(0);
  base = `http://127.0.0.1:${site.address().port}`;
});

after(async () => {
  site.close();
  await disconnectDb();
  await mongo.stop();
});

const page = async (path) => {
  const res = await fetch(`${base}${path}`, { redirect: 'manual' });
  return { res, html: await res.text() };
};

test('/ redirects to the French home page', async () => {
  const { res } = await page('/');
  assert.equal(res.status, 302);
  assert.equal(res.headers.get('location'), '/fr');
});

test('the home page arrives complete, without running JavaScript', async () => {
  const { res, html } = await page('/fr');
  assert.equal(res.status, 200);
  assert.match(html, /<html lang="fr" dir="ltr">/);
  assert.equal(html.match(/<h1/g).length, 1);
  assert.match(html, /Le parfum, à\s+votre mesure/);
  assert.match(html, /href="\/fr\/collections\/parfums-femme"/);
  assert.match(html, /href="\/fr\/produits\/[\w-]+"/);
  assert.match(html, /Explorer par famille olfactive/);
  assert.match(html, /\d+ DH/);
  assert.match(html, /<title>Jasmina Scent \| /);
  assert.match(html, /<meta name="description" content="[^"]{20,}"/);
  assert.match(html, /<link rel="canonical" href="http:\/\/[^"]+\/fr"/);
  const blocks = [...html.matchAll(/<script type="application\/ld\+json" data-head>(.*?)<\/script>/g)];
  assert.deepEqual(
    blocks.map((b) => JSON.parse(b[1])['@type']),
    ['Organization', 'WebSite'],
  );
  assert.match(res.headers.get('cache-control'), /stale-while-revalidate/);
});

test('catalog and product pages are rendered with their data', async () => {
  const list = await page('/fr/collections/parfums-femme');
  assert.equal(list.res.status, 200);
  assert.match(list.html, /href="\/fr\/produits\/[\w-]+"/);
  assert.match(list.html, /<link rel="canonical" href="[^"]+\/fr\/collections\/parfums-femme"/);
  assert.match((await page('/fr/collections?family=floral')).html, /name="robots" content="noindex"/);

  const product = await page('/fr/produits/chanel-n-5');
  assert.equal(product.res.status, 200);
  assert.equal(product.html.match(/<h1/g).length, 1);
  const blocks = [
    ...product.html.matchAll(/<script type="application\/ld\+json" data-head>(.*?)<\/script>/g),
  ].map((b) => JSON.parse(b[1]));
  assert.deepEqual(
    blocks.map((b) => b['@type']),
    ['Product', 'BreadcrumbList'],
  );
  assert.equal(blocks[0].offers[0].priceCurrency, 'MAD');
  assert.equal((await page('/fr/produits/nope')).res.status, 404);
  assert.equal((await page('/fr/collections?gender=nope')).res.status, 404);
});

test("a shopper's own pages render and are never indexed", async () => {
  for (const path of ['/fr/panier', '/fr/commande', '/fr/commande/confirmation', '/fr/compte']) {
    const { res, html } = await page(path);
    assert.equal(res.status, 200, path);
    assert.match(html, /name="robots" content="noindex"/, path);
  }
});

test('missing pages are real 404s and are not indexed', async () => {
  for (const path of ['/fr/nope', '/nope', '/de']) {
    const { res, html } = await page(path);
    assert.equal(res.status, 404, path);
    assert.match(html, /Page introuvable/, path);
    assert.match(html, /name="robots" content="noindex"/, path);
    assert.ok(!html.includes('rel="canonical"'), path);
  }
});

test('CMS text cannot inject markup', async () => {
  await Content.updateOne(
    { key: 'home' },
    { 'sections.0.title.fr': '</script><script>alert(1)</script>', 'seo.title.fr': '"><img src=x>' },
  );
  const { html } = await page('/fr');
  assert.ok(!html.includes('<script>alert(1)'));
  assert.ok(!html.includes('<img src=x>'));
});

test('an unreachable API gives a 503 page, not a crash', async () => {
  api.closeAllConnections();
  await new Promise((resolve) => api.close(resolve));
  const { res, html } = await page('/fr');
  assert.equal(res.status, 503);
  assert.match(html, /momentanément indisponible/);
});
