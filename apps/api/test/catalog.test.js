// The catalog endpoints, against the imported catalog.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { connectDb, disconnectDb } from '../src/config/db.js';
import { readEnv } from '../src/config/env.js';
import { startMemoryMongo } from '../src/config/memoryDb.js';
import * as models from '../src/models/index.js';
import { loadCatalog } from '../src/services/catalog/loadCatalog.js';
import { seedDatabase } from '../src/services/catalog/seedDatabase.js';

const { Collection, Product } = models;
let mongo;
let server;
let base;
let catalog;

before(async () => {
  process.env.NODE_ENV = 'test';
  mongo = await startMemoryMongo();
  await connectDb(mongo.uri);
  await Promise.all(Object.values(models).map((m) => m.init?.()));
  catalog = await loadCatalog();
  await seedDatabase(catalog);
  server = createApp(readEnv({ NODE_ENV: 'test' })).listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});

after(async () => {
  server.close();
  await disconnectDb();
  await mongo.stop();
});

const get = async (path, status = 200) => {
  const res = await fetch(`${base}${path}`);
  assert.equal(res.status, status, path);
  return res.json();
};
const all = async (query = '') => (await get(`/products?limit=60&${query}`)).items;
const soldOutLast = (items) => {
  const first = items.findIndex((p) => !p.inStock);
  return first === -1 || items.slice(first).every((p) => !p.inStock);
};

test('pagination covers every product exactly once', async () => {
  const first = await get('/products');
  assert.deepEqual([first.total, first.limit, first.pages], [58, 24, 3]);
  const seen = [];
  for (let page = 1; page <= first.pages; page += 1) {
    seen.push(...(await get(`/products?page=${page}`)).items.map((p) => p.slug));
  }
  assert.equal(new Set(seen).size, 58);
});

test('every sort keeps sold-out products last and orders the rest', async () => {
  for (const sort of ['featured', 'bestsellers', 'newest', 'price_asc', 'price_desc', 'name']) {
    assert.ok(soldOutLast(await all(`sort=${sort}`)), sort);
  }
  const inStock = (await all('sort=price_asc&available=true')).map((p) => p.minPriceCents);
  assert.equal(inStock.length, 38);
  assert.deepEqual(
    inStock,
    [...inStock].sort((a, b) => a - b),
  );
  const names = (await all('sort=name&available=true')).map((p) => p.name);
  assert.deepEqual(
    names,
    [...names].sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' })),
  );
});

test('filters combine', async () => {
  const items = await all('gender=men&type=decant&available=true');
  assert.ok(items.length > 0);
  assert.ok(items.every((p) => p.gender === 'men' && p.type === 'decant' && p.inStock));

  const brands = await all('brand=dior,mugler');
  assert.deepEqual([...new Set(brands.map((p) => p.brand.slug))].sort(), ['dior', 'mugler']);
  assert.equal((await all('brand=dior&brand=mugler')).length, brands.length);

  const priced = await all('minPrice=50&maxPrice=60');
  assert.ok(priced.length > 0);
  assert.ok(priced.every((p) => p.variants.some((v) => v.priceCents >= 5000 && v.priceCents <= 6000)));

  const woody = await all('family=woody');
  assert.ok(woody.some((p) => p.slug === 'alien-mugler-edp'));
});

test('unknown values match nothing; bad values are refused', async () => {
  assert.equal((await get('/products?brand=nope')).total, 0);
  assert.equal((await get('/products?collection=nope')).total, 0);
  assert.equal((await get('/products?category=nope')).total, 0);
  await get('/products?gender=aliens', 400);
  await get('/products?limit=1000', 400);
  await get('/products?sort=random', 400);
  await get('/products?minPrice=-1', 400);
  assert.equal((await get('/products?utm_source=x')).total, 58);
});

test('search ignores accents and case, ranks names first, and is not a regex', async () => {
  const lancome = await all('q=LANCOME');
  assert.ok(lancome.length >= 3);
  assert.deepEqual(
    (await all('q=lanc%C3%B4me')).map((p) => p.slug),
    lancome.map((p) => p.slug),
  );
  assert.ok((await all('q=sauv'))[0].slug.includes('sauvage'));
  assert.ok((await all('q=jasmin%20sambac')).some((p) => p.slug === 'alien-mugler-edp'));
  assert.equal((await all('q=.*')).length, 0);
  // Punctuation is dropped, so a hostile pattern is just the word inside it.
  assert.equal((await all('q=(a%2B)%2B%24')).length, (await all('q=a')).length);
});

test('a collection keeps the owner’s order', async () => {
  const collection = await Collection.findOne({ slug: 'parfums-femme' }).populate('products');
  const expected = [...collection.products].sort((a, b) => b.inStock - a.inStock).map((p) => p.slug);
  assert.deepEqual(
    (await all('collection=parfums-femme')).map((p) => p.slug),
    expected,
  );
});

test('facet counts match results, and a group ignores its own selection', async () => {
  const facets = await get('/products/facets?gender=women');
  assert.equal(facets.gender.find((g) => g.value === 'men').count, (await get('/products?gender=men')).total);
  const dior = facets.brand.find((b) => b.value === 'dior');
  assert.equal(dior.count, (await get('/products?gender=women&brand=dior')).total);
  assert.equal(facets.available, (await get('/products?gender=women&available=true')).total);
  assert.ok(facets.price.minCents >= 5000 && facets.price.maxCents <= 46000);
});

test('product page data, without private fields', async () => {
  const { product, related } = await get('/products/alien-mugler-edp');
  assert.equal(product.brand.name, 'Mugler');
  assert.deepEqual(product.notes.top, ['Jasmin Sambac']);
  assert.equal(product.variants[0].pricePerMlCents, 1800);
  assert.equal(product.rating, null);
  assert.ok(product.images[0].url);
  assert.ok(related.length > 0 && related.every((p) => p.slug !== product.slug));
  assert.ok(related.some((p) => p.brand?.slug === 'mugler'));
  const json = JSON.stringify({ product, related });
  for (const field of ['sku', 'stockIsPlaceholder', 'source', 'salesCount', 'searchText', '"stock"']) {
    assert.ok(!json.includes(field), field);
  }
});

test('hidden products and sizes are not public', async () => {
  await Product.updateOne({ slug: 'chanel-n-5' }, { active: false });
  await get('/products/chanel-n-5', 404);
  assert.ok(!(await all('q=chanel')).some((p) => p.slug === 'chanel-n-5'));

  const product = await Product.findOne({ slug: 'alien-mugler-edp' });
  product.variants[0].active = false;
  await product.save();
  assert.equal((await get('/products/alien-mugler-edp')).product.variants.length, 2);
});

test('brands, categories and collections', async () => {
  assert.equal((await get('/brands')).items.length, catalog.brands.length);
  assert.equal((await get('/categories')).items.length, 4);
  const collections = (await get('/collections')).items;
  assert.equal(collections.length, 5);
  assert.equal(collections[0].slug, 'parfums-femme');
  assert.equal((await get('/collections/miniatures')).name, 'Miniatures authentiques');
  await get('/brands/nope', 404);
  await Collection.updateOne({ slug: 'miniatures' }, { active: false });
  await get('/collections/miniatures', 404);
  assert.equal((await get('/products?collection=miniatures')).total, 0);
});

test('store settings and published content', async () => {
  const settings = await get('/settings');
  assert.equal(settings.storeName, 'Jasmina Scent');
  assert.equal(settings.navigation.length, 4);
  assert.deepEqual(
    settings.pages.map((p) => p.slug),
    ['about', 'contact'],
  );
  assert.ok(!JSON.stringify(settings).includes('needsConfirmation'));

  const home = await get('/content/home');
  assert.equal(home.sections.length, 14);
  assert.equal(home.sections[0].type, 'hero');
  await get('/content/page:privacy', 404);
});

test('the home page arrives with the catalog data each section shows', async () => {
  await Collection.updateOne({ slug: 'miniatures' }, { active: true });
  const { sections } = await get('/home');
  const by = Object.fromEntries(sections.map((s) => [s.type, s]));
  assert.equal(sections[0].type, 'hero');
  assert.match(by.hero.image.url, /miniatures/);
  assert.equal(by.hero.data.season, 'Hiver 2026');
  assert.equal(by.decant_guide.data.items[0].title, 'Découvrir');
  assert.ok(by.marquee.brands.length > 10);
  assert.equal(by.featured.products.length, 4);
  assert.ok(by.women.products.every((p) => p.inStock));
  assert.ok(by.families.families.every((f) => f.count > 0));
  assert.equal(by.collections.collections.length, 5);
  // Nothing sold yet and no testimonial written: neither section is shown.
  assert.ok(!by.bestsellers && !by.testimonials);

  await Product.updateOne({ slug: by.featured.products[0].slug }, { salesCount: 3 });
  const after = (await get('/home')).sections.find((s) => s.type === 'bestsellers');
  assert.equal(after.products.length, 1);
});

test('newsletter sign-up stores an address once and rejects bad input', async () => {
  const post = (body) =>
    fetch(`${base}/newsletter`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  assert.equal((await post({ email: ' Lina@Example.com ' })).status, 201);
  assert.equal((await post({ email: 'lina@example.com' })).status, 201);
  assert.equal(await models.NewsletterSubscriber.countDocuments(), 1);
  assert.equal((await post({ email: 'nope' })).status, 400);
  assert.equal((await post({ email: 'a@b.com', admin: true })).status, 400);
});
