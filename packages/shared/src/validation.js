// Request schemas used by both the storefront forms and the API.
import { z } from 'zod';
import { PAYMENT_METHODS } from './enums.js';
import { normalizeMoroccanPhone } from './phone.js';

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'Identifiant invalide');

export const moroccanPhoneSchema = z.string().transform((value, ctx) => {
  const phone = normalizeMoroccanPhone(value);
  if (!phone) {
    ctx.addIssue({ code: 'custom', message: 'Numéro de téléphone marocain invalide' });
    return z.NEVER;
  }
  return phone;
});

const text = (min, max) => z.string().trim().min(min).max(max);
const email = z.string().trim().toLowerCase().pipe(z.email('Adresse e-mail invalide'));

/** Checkout carries ids and quantities only. Prices and totals are always computed by the server. */
export const checkoutSchema = z.strictObject({
  items: z
    .array(
      z.strictObject({
        productId: objectIdSchema,
        variantId: objectIdSchema,
        quantity: z.int().min(1).max(20),
      }),
    )
    .min(1)
    .max(50),
  customer: z.strictObject({
    fullName: text(2, 100),
    email: email.optional(),
    phone: moroccanPhoneSchema,
  }),
  shippingAddress: z.strictObject({
    city: text(2, 80),
    address: text(5, 300),
    notes: z.string().trim().max(500).optional(),
  }),
  paymentMethod: z.enum(PAYMENT_METHODS),
  couponCode: z.string().trim().toUpperCase().max(40).optional(),
});

export const contactSchema = z.strictObject({
  name: text(2, 100),
  email,
  phone: moroccanPhoneSchema.optional(),
  message: text(5, 2000),
});

export const newsletterSchema = z.strictObject({ email });
