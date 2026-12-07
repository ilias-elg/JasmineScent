import { checkoutSchema, localeSchema, quoteSchema } from '@jasmina/shared';
import { priceCart } from '../services/cart.js';
import { placeOrder } from '../services/checkout.js';

export async function quote(req, res) {
  const { lines, coupon, ...totals } = await priceCart(quoteSchema.parse(req.body), {
    lang: localeSchema.parse(req.query.lang),
  });
  res.json({
    ...totals,
    lines: lines.map(({ sku: _sku, ...line }) => line),
    coupon: coupon && { code: coupon.code, problem: coupon.problem },
  });
}

/** What the buyer gets back: their own order, without internal fields. */
const toReceipt = (order) => ({
  number: order.number,
  createdAt: order.createdAt,
  customer: order.customer,
  shippingAddress: order.shippingAddress,
  paymentMethod: order.paymentMethod,
  items: order.items.map((item) => ({
    name: item.name,
    brandName: item.brandName,
    variantLabel: item.variantLabel,
    quantity: item.quantity,
    lineTotalCents: item.lineTotalCents,
  })),
  subtotalCents: order.subtotalCents,
  shippingCents: order.shippingCents,
  discountCents: order.discountCents,
  totalCents: order.totalCents,
});

export async function createOrder(req, res) {
  const order = await placeOrder(checkoutSchema.parse(req.body), { userId: req.user?._id });
  res.status(201).json(toReceipt(order));
}
