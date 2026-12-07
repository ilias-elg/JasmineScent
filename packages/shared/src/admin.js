// What the admin may send. Anything not listed is refused.
import { z } from 'zod';
import {
  CONCENTRATIONS,
  COUPON_TYPES,
  FAMILY_KEYS,
  GENDERS,
  HOME_SECTION_TYPES,
  LOCALES,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  PRODUCT_TYPES,
} from './enums.js';
import { objectIdSchema } from './validation.js';

const str = (max) => z.string().trim().max(max);
const languages = (max) =>
  z.strictObject({ fr: str(max).default(''), ar: str(max).default(''), en: str(max).default('') });
export const localizedSchema = (max) => languages(max).prefault({});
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

/** A page of our own, an https address, or nothing. */
const hrefSchema = z
  .string()
  .trim()
  .max(600)
  .regex(/^$|^(https:\/\/|\/(?!\/))\S*$/, 'Adresse invalide');
const httpsSchema = z
  .string()
  .trim()
  .max(300)
  .regex(/^$|^https:\/\/\S+$/, 'Adresse https:// attendue');

export const settingsInputSchema = z.strictObject({
  languages: z
    .array(z.enum(LOCALES))
    .max(3)
    .refine((v) => v.includes('fr'), 'Le français reste toujours proposé'),
  storeName: str(100).min(2),
  contact: z.strictObject({
    email: z.union([z.literal(''), z.email().max(254)]),
    phone: str(30),
    whatsapp: str(30),
    address: localizedSchema(300),
  }),
  social: z.strictObject({ instagram: httpsSchema, facebook: httpsSchema, tiktok: httpsSchema }),
  shipping: z.strictObject({
    defaultFeeCents: cents,
    freeThresholdCents: cents.nullish(),
    cityFees: z.array(z.strictObject({ city: str(80).min(2), feeCents: cents })).max(200),
    deliveryEstimate: localizedSchema(200),
  }),
  payments: z.strictObject({ codEnabled: z.boolean(), onlineEnabled: z.boolean() }),
  navigation: z.array(z.strictObject({ label: localizedSchema(60), href: hrefSchema.min(1) })).max(12),
  announcement: z.strictObject({ enabled: z.boolean(), messages: z.array(localizedSchema(200)).max(8) }),
  seo: z.strictObject({
    titleTemplate: str(100).refine((v) => v.includes('%s'), 'Le modèle doit contenir %s'),
    defaultTitle: localizedSchema(200),
    defaultDescription: localizedSchema(500),
    ogImage: hrefSchema,
    googleVerification: str(200),
    bingVerification: str(200),
    aiCrawlers: z
      .array(
        z.strictObject({
          agent: str(60).regex(/^[\w.-]+$/, 'Nom de robot invalide'),
          allow: z.boolean(),
        }),
      )
      .max(30),
  }),
});

/** Free-form parts of a home section: only these keys exist. */
const sectionDataSchema = z.strictObject({
  collection: str(200).optional(),
  image: imageSchema.nullish(),
  season: languages(60).optional(),
  caption: languages(120).optional(),
  items: z
    .array(
      z.strictObject({
        size: str(20).optional(),
        title: languages(120).optional(),
        text: languages(600).optional(),
        question: languages(300).optional(),
        answer: languages(3000).optional(),
        quote: languages(600).optional(),
        author: str(80).optional(),
      }),
    )
    .max(30)
    .optional(),
});

export const contentInputSchema = z.strictObject({
  title: localizedSchema(200),
  body: localizedSchema(50_000),
  published: z.boolean(),
  sections: z
    .array(
      z.strictObject({
        type: z.enum(HOME_SECTION_TYPES),
        enabled: z.boolean(),
        eyebrow: localizedSchema(120),
        title: localizedSchema(200),
        text: localizedSchema(5000),
        ctaLabel: localizedSchema(60),
        ctaHref: hrefSchema,
        data: sectionDataSchema,
      }),
    )
    .max(30)
    .default([]),
  faq: z
    .array(z.strictObject({ question: localizedSchema(300), answer: localizedSchema(3000) }))
    .max(60)
    .default([]),
  seo: z.strictObject({
    title: localizedSchema(200),
    description: localizedSchema(500),
    ogImage: hrefSchema,
    noindex: z.boolean(),
  }),
});

/** "home", "faq" or "page:some-name". */
export const contentKeySchema = z.string().regex(/^(home|faq|page:[a-z0-9]+(-[a-z0-9]+)*)$/);

export const couponInputSchema = z
  .strictObject({
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9_-]{3,40}$/, 'Lettres, chiffres et tirets (3 au minimum)'),
    type: z.enum(COUPON_TYPES),
    value: z.int().min(1).max(100_000_000),
    minSubtotalCents: cents,
    startsAt: z.coerce.date().nullable(),
    endsAt: z.coerce.date().nullable(),
    maxUses: z.int().min(1).nullable(),
    active: z.boolean(),
  })
  .refine((v) => v.type !== 'percent' || v.value <= 100, {
    path: ['value'],
    message: '100 % au maximum',
  })
  .refine((v) => !v.startsAt || !v.endsAt || v.endsAt > v.startsAt, {
    path: ['endsAt'],
    message: 'La fin doit suivre le début',
  });
