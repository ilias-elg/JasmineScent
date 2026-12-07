import { profileSchema } from '@jasmina/shared';
import { Order } from '../models/index.js';
import { toUser } from './auth.controller.js';

export async function listMyOrders(req, res) {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50).lean();
  res.set('Cache-Control', 'no-store').json({
    items: orders.map((order) => ({
      number: order.number,
      createdAt: order.createdAt,
      status: order.status,
      totalCents: order.totalCents,
      items: order.items.map(({ name, variantLabel, quantity }) => ({ name, variantLabel, quantity })),
    })),
  });
}

export async function updateProfile(req, res) {
  req.user.set(profileSchema.parse(req.body));
  await req.user.save();
  res.json({ user: toUser(req.user) });
}
