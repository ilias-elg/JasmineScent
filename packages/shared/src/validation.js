// Request schemas used by both the storefront forms and the API.
import { z } from 'zod';
import { FAMILY_KEYS, GENDERS, LOCALES, PAYMENT_METHODS, PRODUCT_SORTS, PRODUCT_TYPES } from './enums.js';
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

const cartItems = z
  .array(
    z.strictObject({
      productId: objectIdSchema,
      variantId: objectIdSchema,
      quantity: z.int().min(1).max(20),
    }),
  )
  .min(1)
  .max(50);
const couponCode = z.string().trim().toUpperCase().max(40).optional();

/** Asking what a basket costs. */
export const quoteSchema = z.strictObject({
  items: cartItems,
  city: z.string().trim().max(80).optional(),
  couponCode,
});

/** Checkout carries ids and quantities only. Prices and totals are always computed by the server. */
export const checkoutSchema = z.strictObject({
  items: cartItems,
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
  couponCode,
});

export const contactSchema = z.strictObject({
  name: text(2, 100),
  email,
  phone: moroccanPhoneSchema.optional(),
  message: text(5, 2000),
});

/** What a signed-in customer may change about themselves. Email and role come from sign-in only. */
export const profileSchema = z.strictObject({
  name: text(2, 100),
  phone: z.union([z.literal(''), moroccanPhoneSchema]),
  city: text(0, 80),
  address: text(0, 300),
});

/** Email and password sign-up and sign-in. */
const password = z.string().min(8, 'Au moins 8 caractères').max(128);
export const registerSchema = z.strictObject({ name: text(2, 100), email, password });
export const loginSchema = z.strictObject({ email, password: z.string().min(1).max(128) });

export const newsletterSchema = z.strictObject({ email });

// Query strings: a filter may be written "a,b" or repeated (?brand=a&brand=b).
const list = (item) =>
  z
    .union([z.string(), z.array(z.string())])
    .transform((value) =>
      [value]
        .flat()
        .flatMap((v) => v.split(','))
        .map((v) => v.trim())
        .filter(Boolean),
    )
    .pipe(z.array(item).max(40))
    .optional();
const slug = z
  .string()
  .max(200)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const dirhams = z.coerce.number().min(0).max(1_000_000).optional();
const flag = z
  .enum(['true', 'false', '1', '0'])
  .transform((v) => v === 'true' || v === '1')
  .optional();

export const localeSchema = z.enum(LOCALES).catch('fr').default('fr');

/** Product listing parameters. Unknown ones (tracking tags...) are ignored. */
export const productQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  brand: list(slug),
  category: slug.optional(),
  collection: slug.optional(),
  gender: list(z.enum(GENDERS)),
  type: list(z.enum(PRODUCT_TYPES)),
  family: list(z.enum(FAMILY_KEYS)),
  minPrice: dirhams,
  maxPrice: dirhams,
  available: flag,
  featured: flag,
  sort: z.enum(PRODUCT_SORTS).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(60).default(24),
  lang: localeSchema,
});
