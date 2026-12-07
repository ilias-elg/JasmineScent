// Delivery and discount arithmetic, in centimes. The server's result is the only one that counts.
import { foldText } from './slugify.js';

export function shippingFee(shipping, city, amountCents) {
  const { defaultFeeCents = 0, freeThresholdCents, cityFees = [] } = shipping ?? {};
  if (freeThresholdCents && amountCents >= freeThresholdCents) return 0;
  const match = city && cityFees.find((entry) => foldText(entry.city) === foldText(city));
  return match ? match.feeCents : defaultFeeCents;
}

/** Why a coupon cannot be used now, or null when it can. */
export function couponProblem(coupon, subtotalCents, now = new Date()) {
  if (!coupon?.active) return 'unknown';
  if (coupon.startsAt && now < coupon.startsAt) return 'unknown';
  if (coupon.endsAt && now > coupon.endsAt) return 'expired';
  if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) return 'expired';
  if (subtotalCents < (coupon.minSubtotalCents ?? 0)) return 'minimum';
  return null;
}

export const couponDiscount = (coupon, subtotalCents) =>
  coupon.type === 'percent'
    ? Math.round((subtotalCents * coupon.value) / 100)
    : Math.min(coupon.value, subtotalCents);
