// Runs a persistent local MongoDB for development (data in apps/api/.data). Ctrl+C to stop.
import path from 'node:path';
import { API_ROOT } from '../src/config/env.js';
import { startPersistentMongo } from '../src/config/memoryDb.js';

const mongo = await startPersistentMongo({ port: 27027, dbPath: path.join(API_ROOT, '.data', 'mongo') });
console.log('Local MongoDB is running. Put this in .env:');
console.log(`MONGODB_URI=${mongo.uri}`);

const stop = async () => {
  await mongo.stop();
  process.exit(0);
};
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
mongo.exited.then(() => process.exit(0));
