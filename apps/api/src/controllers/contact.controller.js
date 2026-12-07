import { contactSchema } from '@jasmina/shared';
import { ContactMessage } from '../models/index.js';

export async function sendMessage(req, res) {
  await ContactMessage.create(contactSchema.parse(req.body));
  res.status(201).json({ ok: true });
}
