import { Counter } from '../models/index.js';

/** Readable sequential order numbers, e.g. JS-26-00123. The sequence restarts each year. */
export async function nextOrderNumber({ session, now = new Date() } = {}) {
  const year = now.getUTCFullYear();
  const counter = await Counter.findOneAndUpdate(
    { _id: `order-${year}` },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after', session },
  );
  return `JS-${String(year).slice(-2)}-${String(counter.seq).padStart(5, '0')}`;
}
