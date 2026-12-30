// The Vercel function that serves the API. The database connection is made once per warm instance.
import { createApp } from '../src/app.js';
import { connectDb } from '../src/config/db.js';
import { readEnv } from '../src/config/env.js';

let ready;

function start() {
  return (async () => {
    const env = readEnv();
    await connectDb(env.MONGODB_URI);
    return createApp(env);
  })().catch((error) => {
    // A failed start is retried by the next request.
    ready = undefined;
    throw error;
  });
}

export default async function handler(req, res) {
  ready ??= start();
  try {
    (await ready)(req, res);
  } catch (error) {
    console.error('API failed to start', error);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: { code: 'unavailable', message: 'Service indisponible' } }));
  }
}
