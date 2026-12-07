import { createApp } from './app.js';
import { connectDb, disconnectDb } from './config/db.js';
import { loadEnvFile, readEnv } from './config/env.js';
import { logger } from './utils/logger.js';

async function main() {
  loadEnvFile();
  const env = readEnv();

  let memory;
  let uri = env.MONGODB_URI;
  if (!uri) {
    // readEnv() already rejects this in production.
    const { startMemoryMongo } = await import('./config/memoryDb.js');
    memory = await startMemoryMongo();
    uri = memory.uri;
    logger.warn('MONGODB_URI is empty: using a throwaway in-memory database. Data is lost on exit.');
  }
  await connectDb(uri);
  logger.info('MongoDB connected');
  if (memory) {
    const { loadCatalog } = await import('./services/catalog/loadCatalog.js');
    const { seedDatabase } = await import('./services/catalog/seedDatabase.js');
    const created = await seedDatabase(await loadCatalog());
    logger.info(`Seeded the throwaway database with ${created.products} products`);
  }

  const server = createApp(env).listen(env.PORT, (error) => {
    if (error) throw error;
    logger.info(`API listening on port ${env.PORT}`);
  });

  const shutdown = async () => {
    server.close();
    await disconnectDb();
    await memory?.stop();
    process.exit(0);
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

main().catch((error) => {
  logger.error('API failed to start', error);
  process.exit(1);
});
