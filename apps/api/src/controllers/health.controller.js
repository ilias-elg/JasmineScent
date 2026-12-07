import { isDbReady } from '../config/db.js';

export function getHealth(_req, res) {
  const db = isDbReady();
  res.status(db ? 200 : 503).json({ status: db ? 'ok' : 'degraded', database: db ? 'connected' : 'down' });
}
