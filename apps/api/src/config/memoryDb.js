// Development and test databases. Both are single-node replica sets, because checkout uses transactions.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';

/** Throwaway database for tests and zero-config development. */
export async function startMemoryMongo({ dbName = 'jasmina-scent' } = {}) {
  const { MongoMemoryReplSet } = await import('mongodb-memory-server');
  const replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, name: 'rs0', storageEngine: 'wiredTiger' },
  });
  return { uri: replSet.getUri(dbName), stop: () => replSet.stop() };
}

/**
 * Local database that keeps its data between runs. mongod is spawned directly on a fixed port:
 * the replica set stores its own address, so the port must not change from one run to the next.
 */
export async function startPersistentMongo({ port, dbPath, dbName = 'jasmina-scent' }) {
  const { MongoBinary } = await import('mongodb-memory-server');
  mkdirSync(dbPath, { recursive: true });
  const binary = await MongoBinary.getPath();
  const logPath = path.join(dbPath, 'mongod.log');
  const child = spawn(
    binary,
    [
      '--dbpath',
      dbPath,
      '--port',
      String(port),
      '--bind_ip',
      '127.0.0.1',
      '--replSet',
      'rs0',
      '--logpath',
      logPath,
    ],
    { stdio: 'ignore' },
  );
  const exited = once(child, 'exit');
  const failed = exited.then(([code]) => {
    throw new Error(`mongod exited with code ${code}. Is port ${port} already in use? See ${logPath}`);
  });
  failed.catch(() => {});

  // A client of our own, so the app calling mongoose.disconnect() does not close it.
  const client = new mongoose.mongo.MongoClient(`mongodb://127.0.0.1:${port}/?directConnection=true`);
  const run = (command) => client.db('admin').command(command);

  const ready = async () => {
    try {
      await run({ replSetInitiate: { _id: 'rs0', members: [{ _id: 0, host: `127.0.0.1:${port}` }] } });
    } catch (error) {
      if (error.codeName !== 'AlreadyInitialized') throw error;
    }
    for (let attempt = 0; attempt < 150; attempt += 1) {
      if ((await run({ hello: 1 })).isWritablePrimary) return;
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    throw new Error('MongoDB did not become primary in time');
  };
  try {
    await Promise.race([ready(), failed]);
  } catch (error) {
    child.kill();
    await client.close();
    throw error;
  }

  return {
    uri: `mongodb://127.0.0.1:${port}/${dbName}?replicaSet=rs0`,
    exited,
    async stop() {
      if (child.exitCode !== null) return;
      // The server closes the connection while shutting down, which surfaces as an error.
      await run({ shutdown: 1, force: true }).catch(() => {});
      await client.close();
      await exited;
    },
  };
}
