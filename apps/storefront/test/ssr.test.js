// Renders the built storefront against a real API, and reads the HTML the way a crawler would.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../../api/src/app.js';
import { connectDb, disconnectDb } from '../../api/src/config/db.js';
import { readEnv } from '../../api/src/config/env.js';
import { startMemoryMongo } from '../../api/src/config/memoryDb.js';
import { Content, StoreSettings } from '../../api/src/models/index.js';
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
    ['Organization', 'WebSite', 'FAQPage'],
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

test('written pages, the contact form and the footer links work', async () => {
  const about = await page('/fr/pages/about');
  assert.equal(about.res.status, 200);
  assert.match(about.html, /<h1[^>]*>À propos<\/h1>/);
  assert.match((await page('/fr/pages/contact')).html, /<form[\s\S]*name="message"/);
  // Not published: not there.
  assert.equal((await page('/fr/pages/terms')).res.status, 404);
});

test('robots, sitemap and llms.txt follow the shop', async () => {
  const robots = await page('/robots.txt');
  assert.match(robots.res.headers.get('content-type'), /^text\/plain/);
  assert.match(robots.html, /User-agent: GPTBot\nDisallow: \/api\//);
  assert.match(robots.html, /Sitemap: http:\/\/[^\n]+\/sitemap\.xml/);
  const sitemap = await page('/sitemap.xml');
  assert.match(sitemap.html, /<loc>http:\/\/[^<]+\/fr\/produits\/[\w-]+<\/loc><lastmod>\d{4}-\d{2}-\d{2}/);
  assert.match(sitemap.html, /\/fr\/pages\/about<\/loc>/);
  assert.doesNotMatch(sitemap.html, /terms|panier/);
  assert.match((await page('/llms.txt')).html, /^# Jasmina Scent\n[\s\S]+## Parfums\n- \[/);
});

test('a language is served only once the owner opens it', async () => {
  const closed = await page('/ar/collections');
  assert.equal(closed.res.status, 302);
  assert.equal(closed.res.headers.get('location'), '/fr/collections');
  await StoreSettings.updateOne({}, { languages: ['fr', 'ar'] });
  // The API caches settings only through HTTP headers, so the change shows at once here.
  const open = await page('/ar');
  assert.equal(open.res.status, 200);
  assert.match(open.html, /<html lang="ar" dir="rtl">/);
  assert.match(open.html, /href="\/ar\/collections\/parfums-femme"/);
  assert.match(open.html, /hreflang="ar"/);
  await StoreSettings.updateOne({}, { languages: ['fr'] });
});

// Last: it stops the API.
test('an unreachable API gives a 503 page, not a crash', async () => {
  api.closeAllConnections();
  await new Promise((resolve) => api.close(resolve));
  const { res, html } = await page('/fr');
  assert.equal(res.status, 503);
  assert.match(html, /momentanément indisponible/);
});
