// Saves what the API answers for the pages built so far, so a preview can be hosted without a database.
//   npm run snapshot -w @jasmina/storefront
import { writeFile } from 'node:fs/promises';
import { createApp } from '../../api/src/app.js';
import { connectDb, disconnectDb } from '../../api/src/config/db.js';
import { readEnv } from '../../api/src/config/env.js';
import { startMemoryMongo } from '../../api/src/config/memoryDb.js';
import { loadCatalog } from '../../api/src/services/catalog/loadCatalog.js';
import { seedDatabase } from '../../api/src/services/catalog/seedDatabase.js';

const PATHS = ['/settings', '/home'];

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

const data = {};
for (const path of PATHS) {
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api${path}?lang=fr`);
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  data[path] = JSON.parse(await response.text(), (key, value) =>
    // Save dates are dropped to keep the file quiet, and photo addresses become their sources.
    key === 'updatedAt' ? undefined : (sources.get(value) ?? value),
  );
}
await writeFile(
  new URL('../hosting/preview-data.json', import.meta.url),
  `${JSON.stringify(data, null, 2)}\n`,
);

server.close();
await disconnectDb();
await mongo.stop();
console.log(`Saved ${PATHS.join(', ')}`);
