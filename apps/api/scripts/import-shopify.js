// Reads the current Shopify store's public feed into seed-data/catalog.json and downloads its photos.
// Safe to re-run: photos already on disk are skipped, and nothing is written if a request fails.
//   npm run import:catalog                  catalog + photos
//   npm run import:catalog -- --no-images   catalog only
import { existsSync } from 'node:fs';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { API_ROOT } from '../src/config/env.js';
import { buildCatalog } from '../src/services/catalog/parseShopify.js';

const STORE = 'https://jasminascentofficial.com';
const IMAGE_DIR = path.join(API_ROOT, 'seed-images');
const CATALOG_FILE = path.join(API_ROOT, 'seed-data', 'catalog.json');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** GET with backoff: the store rate-limits quick successive requests. */
async function get(url, attempts = 6) {
  for (let attempt = 1; ; attempt += 1) {
    const response = await fetch(url, { signal: AbortSignal.timeout(60_000) }).catch((error) => error);
    if (response.ok) return response;
    const retryable = !response.status || response.status === 429 || response.status >= 500;
    if (!retryable || attempt >= attempts) {
      throw new Error(`GET ${url} failed: ${response.status ?? response.message}`);
    }
    await sleep(3000 * attempt);
  }
}

async function getJson(url) {
  await sleep(1500);
  return (await get(url)).json();
}

async function getAll(url, key) {
  const items = [];
  for (let page = 1; page <= 40; page += 1) {
    const batch = (await getJson(`${url}?limit=250&page=${page}`))[key];
    items.push(...batch);
    if (batch.length < 250) break;
  }
  return items;
}

async function download({ sourceUrl, file }) {
  const target = path.join(IMAGE_DIR, file);
  if (existsSync(target)) return false;
  await mkdir(path.dirname(target), { recursive: true });
  const response = await get(sourceUrl);
  // Write then rename, so an interrupted run never leaves a half file behind.
  await writeFile(`${target}.part`, Buffer.from(await response.arrayBuffer()));
  await rename(`${target}.part`, target);
  await sleep(250);
  return true;
}

const products = await getAll(`${STORE}/products.json`, 'products');
if (!products.length) throw new Error('The store returned no products; keeping the existing catalog');
const collections = await getAll(`${STORE}/collections.json`, 'collections');
const membership = {};
for (const { handle } of collections) {
  membership[handle] = await getAll(
    `${STORE}/collections/${encodeURIComponent(handle)}/products.json`,
    'products',
  );
}

const catalog = buildCatalog(products, collections, membership);
await mkdir(path.dirname(CATALOG_FILE), { recursive: true });
await writeFile(
  CATALOG_FILE,
  `${JSON.stringify({ source: STORE, importedAt: new Date().toISOString(), ...catalog }, null, 2)}\n`,
);
console.log(
  `Catalog: ${catalog.products.length} products, ${catalog.brands.length} brands, ${catalog.collections.length} collections`,
);

if (!process.argv.includes('--no-images')) {
  const images = [
    ...catalog.products.flatMap((p) => p.images),
    ...catalog.collections.map((c) => c.image).filter(Boolean),
  ];
  let downloaded = 0;
  const failed = [];
  for (const image of images) {
    try {
      if (await download(image)) downloaded += 1;
    } catch (error) {
      failed.push(error.message);
    }
  }
  console.log(`Photos: ${images.length} listed, ${downloaded} downloaded, ${failed.length} failed`);
  if (failed.length) {
    console.error(failed.join('\n'));
    process.exitCode = 1;
  }
}
