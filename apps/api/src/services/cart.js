// Prices a basket from the database. Nothing the browser says about money is used.
import { couponDiscount, couponProblem, shippingFee } from '@jasmina/shared';
import { Coupon, Product, StoreSettings } from '../models/index.js';
import { MAX_QUANTITY, toImage } from '../utils/serialize.js';

/** The same size listed twice counts once, with the quantities added. */
function merge(items) {
  const lines = new Map();
  for (const { productId, variantId, quantity } of items) {
    const key = `${productId}:${variantId}`;
    const total = Math.min((lines.get(key)?.quantity ?? 0) + quantity, MAX_QUANTITY);
    lines.set(key, { productId, variantId, quantity: total });
  }
  return [...lines.values()];
}

export async function priceCart({ items, city, couponCode }, { lang = 'fr', session = null } = {}) {
  const wanted = merge(items);
  // One query at a time inside a transaction: a session cannot run two operations at once.
  const products = await Product.find({ _id: { $in: wanted.map((i) => i.productId) }, active: true })
    .populate({ path: 'brand', select: 'name', options: { session } })
    .session(session);
  const settings = await StoreSettings.getCurrent().session(session).lean();
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const lines = wanted.map((item) => {
    const product = byId.get(item.productId);
    const variant = product?.variants.id(item.variantId);
    if (!variant?.active) return { ...item, issue: 'unavailable', unitPriceCents: 0, lineTotalCents: 0 };
    const issue = variant.stock === 0 ? 'sold_out' : variant.stock < item.quantity ? 'insufficient' : null;
    return {
      ...item,
      issue,
      maxQuantity: Math.min(variant.stock, MAX_QUANTITY),
      slug: product.slug,
      name: product.name,
      brandName: product.brand?.name ?? '',
      variantLabel: variant.label,
      sku: variant.sku,
      image: toImage(product.images[0], lang),
      unitPriceCents: variant.priceCents,
      lineTotalCents: issue ? 0 : variant.priceCents * item.quantity,
    };
  });

  const subtotalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);
  let discountCents = 0;
  let coupon = null;
  if (couponCode) {
    const found = await Coupon.findOne({ code: couponCode }).session(session).lean();
    const problem = couponProblem(found, subtotalCents);
    if (!problem) discountCents = couponDiscount(found, subtotalCents);
    coupon = { code: couponCode, problem, id: problem ? null : found._id };
  }
  const shippingCents = subtotalCents
    ? shippingFee(settings?.shipping, city, subtotalCents - discountCents)
    : 0;
  return {
    lines,
    coupon,
    subtotalCents,
    discountCents,
    shippingCents,
    totalCents: subtotalCents - discountCents + shippingCents,
    ready: lines.every((line) => !line.issue),
  };
}
