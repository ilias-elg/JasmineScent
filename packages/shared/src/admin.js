// What the admin may send. Anything not listed is refused.
import { z } from 'zod';
import {
  CONCENTRATIONS,
  FAMILY_KEYS,
  GENDERS,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  PRODUCT_TYPES,
} from './enums.js';
import { objectIdSchema } from './validation.js';

const str = (max) => z.string().trim().max(max);
export const localizedSchema = (max) =>
  z
    .strictObject({ fr: str(max).default(''), ar: str(max).default(''), en: str(max).default('') })
    .prefault({});
/** Our own paths or https addresses only, never "javascript:" and the like. */
export const imageUrlSchema = z
  .string()
  .trim()
  .max(600)
  .regex(/^(https:\/\/|\/(?!\/))\S+$/, 'Adresse invalide');
const cents = z.int().min(0).max(100_000_000);
const words = z.array(str(80).min(1)).max(40);

const imageSchema = z.strictObject({
  url: imageUrlSchema,
  alt: localizedSchema(300),
  width: z.int().positive().nullish(),
  height: z.int().positive().nullish(),
  publicId: str(300).nullish(),
  sourceUrl: str(600).nullish(),
});

const variantSchema = z.strictObject({
  id: objectIdSchema.nullish(),
  label: str(60).min(1),
  sizeMl: z.number().min(0).max(10_000).nullish(),
  priceCents: cents,
  compareAtPriceCents: cents.nullish(),
  stock: z.int().min(0).max(1_000_000),
  /** The figure the editor started from, so sales made meanwhile are not undone. */
  previousStock: z.int().min(0).nullish(),
  active: z.boolean().default(true),
});

export const productInputSchema = z.strictObject({
  name: str(200).min(2),
  slug: z
    .string()
    .trim()
    .max(200)
    .regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, 'Lettres minuscules, chiffres et tirets')
    .default(''),
  brandId: objectIdSchema.nullish(),
  categoryId: objectIdSchema.nullish(),
  collectionIds: z.array(objectIdSchema).max(50).default([]),
  gender: z.enum(GENDERS).nullish(),
  type: z.enum(PRODUCT_TYPES),
  concentration: z.enum(CONCENTRATIONS).nullish(),
  family: str(120).default(''),
  familyKeys: z.array(z.enum(FAMILY_KEYS)).max(10).default([]),
  notes: z.strictObject({ top: words, heart: words, base: words }),
  launchYear: z.int().min(1700).max(2200).nullish(),
  perfumers: words.default([]),
  shortDescription: localizedSchema(500),
  description: localizedSchema(20_000),
  images: z.array(imageSchema).max(12),
  variants: z.array(variantSchema).min(1).max(20),
  featured: z.boolean().default(false),
  active: z.boolean().default(true),
  seo: z
    .strictObject({
      title: localizedSchema(200),
      description: localizedSchema(500),
      noindex: z.boolean().default(false),
    })
    .prefault({}),
});

export const orderUpdateSchema = z
  .strictObject({
    status: z.enum(ORDER_STATUSES).optional(),
    paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
    note: str(500).optional(),
  })
  .refine((v) => v.status || v.paymentStatus || v.note, 'Rien à modifier');

export const adminListSchema = z.object({
  q: str(80).optional(),
  status: z.enum(ORDER_STATUSES).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
