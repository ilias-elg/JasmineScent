// Moving an order along, and giving stock back when a sale falls through.
import { ORDER_TRANSITIONS } from '@jasmina/shared';
import mongoose from 'mongoose';
import { Order, Payment, Product } from '../models/index.js';
import { HttpError } from '../utils/errors.js';

async function restock(order, session) {
  for (const item of order.items) {
    // A product or size deleted since the sale simply has nothing to receive the stock.
    await Product.updateOne(
      { _id: item.product, 'variants._id': item.variantId },
      { $inc: { 'variants.$.stock': item.quantity, salesCount: -item.quantity } },
      { session },
    );
    await Product.refreshAvailability(item.product, { session });
  }
  order.stockRestoredAt = new Date();
}

export async function updateOrder(id, { status, paymentStatus, note }, { userId }) {
  let updated;
  await mongoose.connection.transaction(async (session) => {
    const order = await Order.findById(id).session(session);
    if (!order) throw new HttpError(404, 'order_not_found', 'Commande introuvable');

    if (status && status !== order.status) {
      if (!ORDER_TRANSITIONS[order.status].includes(status)) {
        throw new HttpError(409, 'bad_transition', 'Ce changement de statut n’est pas possible');
      }
      order.status = status;
      if (['cancelled', 'returned'].includes(status) && !order.stockRestoredAt) await restock(order, session);
      // Cash on delivery is collected when the parcel is handed over.
      if (status === 'delivered' && order.paymentMethod === 'cod') order.paymentStatus = 'paid';
    }
    if (paymentStatus) order.paymentStatus = paymentStatus;
    order.statusHistory.push({ status: order.status, by: userId, note });
    await order.save({ session });
    await Payment.updateMany({ order: order._id }, { status: order.paymentStatus }, { session });
    updated = order;
  });
  return updated;
}
