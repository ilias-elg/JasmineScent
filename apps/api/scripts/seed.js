// npm run seed: loads the imported catalog and sample content into MONGODB_URI.
import { connectDb, disconnectDb } from '../src/config/db.js';
import { loadEnvFile, readEnv } from '../src/config/env.js';
import * as models from '../src/models/index.js';
import { loadCatalog } from '../src/services/catalog/loadCatalog.js';
import { seedDatabase } from '../src/services/catalog/seedDatabase.js';

loadEnvFile();
const { MONGODB_URI } = readEnv();
if (!MONGODB_URI) {
  console.error('Set MONGODB_URI in .env first (run `npm run db:dev` for a local one).');
  process.exit(1);
}
await connectDb(MONGODB_URI);
try {
  await Promise.all(Object.values(models).map((m) => m.init?.()));
  console.log('Created:', await seedDatabase(await loadCatalog()));
} finally {
  await disconnectDb();
}
