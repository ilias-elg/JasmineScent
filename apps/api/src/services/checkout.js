// Placing an order: price, take the stock, use the coupon and write the order, all or nothing.
import mongoose from 'mongoose';
import { Coupon, Order, Payment, Product, StoreSettings } from '../models/index.js';
import { HttpError } from '../utils/errors.js';
import { priceCart } from './cart.js';
import { nextOrderNumber } from './orderNumber.js';

const unavailable = (lines) =>
  new HttpError(
    409,
    'out_of_stock',
    'Un article n’est plus disponible dans la quantité demandée',
    lines.map(({ productId, variantId, issue }) => ({ productId, variantId, issue })),
  );

/** Removes the stock only if enough is still there, so two buyers cannot both get the last one. */
async function takeStock(line, session) {
  const result = await Product.updateOne(
    {
      _id: line.productId,
      active: true,
      variants: { $elemMatch: { _id: line.variantId, active: true, stock: { $gte: line.quantity } } },
    },
    { $inc: { 'variants.$.stock': -line.quantity, salesCount: line.quantity } },
    { session },
  );
  if (!result.modifiedCount) throw unavailable([{ ...line, issue: 'sold_out' }]);
  await Product.refreshAvailability(line.productId, { session });
}

async function useCoupon(coupon, session) {
  const result = await Coupon.updateOne(
    {
      _id: coupon.id,
      $or: [{ maxUses: null }, { $expr: { $lt: ['$usedCount', '$maxUses'] } }],
    },
    { $inc: { usedCount: 1 } },
    { session },
  );
  if (!result.modifiedCount) throw new HttpError(409, 'coupon_expired', 'Ce code n’est plus disponible');
}

export async function placeOrder(input, { userId } = {}) {
  const { customer, shippingAddress, paymentMethod } = input;
  const settings = await StoreSettings.getCurrent().lean();
  const enabled = { cod: settings?.payments.codEnabled, online: settings?.payments.onlineEnabled };
  if (!enabled[paymentMethod]) {
    throw new HttpError(400, 'payment_unavailable', 'Ce mode de paiement n’est pas disponible');
  }

  // The transaction runs the whole block again after a write conflict with another buyer.
  let placed;
  await mongoose.connection.transaction(async (session) => {
    const quote = await priceCart(
      { items: input.items, city: shippingAddress.city, couponCode: input.couponCode },
      { session },
    );
    if (!quote.ready) throw unavailable(quote.lines.filter((line) => line.issue));
    if (quote.coupon?.problem) throw new HttpError(409, `coupon_${quote.coupon.problem}`, 'Code non valable');

    for (const line of quote.lines) await takeStock(line, session);
    if (quote.coupon) await useCoupon(quote.coupon, session);

    const [order] = await Order.create(
      [
        {
          number: await nextOrderNumber({ session }),
          user: userId,
          customer,
          shippingAddress,
          items: quote.lines.map((line) => ({
            ...line,
            product: line.productId,
            image: line.image?.url,
          })),
          subtotalCents: quote.subtotalCents,
          shippingCents: quote.shippingCents,
          discountCents: quote.discountCents,
          totalCents: quote.totalCents,
          couponCode: quote.coupon?.code,
          paymentMethod,
          statusHistory: [{ status: 'pending' }],
        },
      ],
      { session },
    );
    await Payment.create(
      [{ order: order._id, provider: paymentMethod, amountCents: order.totalCents, status: 'unpaid' }],
      { session },
    );
    placed = order;
  });
  return placed;
}
