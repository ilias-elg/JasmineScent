import { newsletterSchema } from '@jasmina/shared';
import { NewsletterSubscriber } from '../models/index.js';

/** The same answer whether or not the address was already there. */
export async function subscribe(req, res) {
  const { email } = newsletterSchema.parse(req.body);
  await NewsletterSubscriber.updateOne({ email }, { $setOnInsert: { email } }, { upsert: true });
  res.status(201).json({ ok: true });
}
