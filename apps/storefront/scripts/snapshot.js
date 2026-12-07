// Saves what the API answers for the pages built so far, so a preview can be hosted without a database.
//   npm run snapshot -w @jasmina/storefront
import { writeFile } from 'node:fs/promises';
import { createApp } from '../../api/src/app.js';
import { connectDb, disconnectDb } from '../../api/src/config/db.js';
import { readEnv } from '../../api/src/config/env.js';
import { startMemoryMongo } from '../../api/src/config/memoryDb.js';
import { loadCatalog } from '../../api/src/services/catalog/loadCatalog.js';
import { seedDatabase } from '../../api/src/services/catalog/seedDatabase.js';

const PAGES = ['/settings', '/home', '/seo', '/content/home'];

process.env.NODE_ENV = 'test';
const mongo = await startMemoryMongo();
await connectDb(mongo.uri);
const catalog = await loadCatalog();
await seedDatabase(catalog);
// The hosted preview has no photo folder: it shows each picture from where it was imported.
const sources = new Map(
  [...catalog.products.flatMap((p) => p.images), ...catalog.collections.map((c) => c.image)]
    .filter(Boolean)
    .map((i) => [`/api/media/seed/${i.file}`, i.sourceUrl]),
);
const server = createApp(readEnv({ NODE_ENV: 'test' })).listen(0);

const get = async (path) => {
  const url = new URL(`http://127.0.0.1:${server.address().port}/api${path}`);
  url.searchParams.set('lang', 'fr');
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  // Save dates are dropped to keep the file quiet, and photo addresses become their sources.
  return JSON.parse(await response.text(), (key, value) =>
    key === 'updatedAt' ? undefined : (sources.get(value) ?? value),
  );
};
const slugs = async (query) => {
  const first = await get(`/products?limit=60&${query}`);
  const items = [...first.items];
  for (let page = 2; page <= first.pages; page += 1) {
    items.push(...(await get(`/products?limit=60&${query}&page=${page}`)).items);
  }
  return items.map((p) => p.slug);
};

const data = { pages: {}, order: {}, products: [], related: {}, collections: [], brands: [] };
for (const path of PAGES) data.pages[path] = await get(path);
for (const { slug } of data.pages['/settings'].pages) {
  const path = `/content/${slug === 'faq' ? 'faq' : `page:${slug}`}`;
  data.pages[path] = await get(path);
}
data.order = { featured: await slugs('sort=featured'), newest: await slugs('sort=newest') };
for (const slug of data.order.featured) {
  const { product, related } = await get(`/products/${slug}`);
  data.products.push(product);
  data.related[slug] = related.map((p) => p.slug);
}
for (const group of (await get('/collections')).items) {
  data.collections.push({ ...group, productSlugs: await slugs(`collection=${group.slug}`) });
}
data.brands = (await get('/brands')).items;
await writeFile(new URL('../hosting/preview-data.json', import.meta.url), `${JSON.stringify(data)}\n`);

server.close();
await disconnectDb();
await mongo.stop();
console.log(`Saved ${data.products.length} products and ${PAGES.join(', ')}`);
