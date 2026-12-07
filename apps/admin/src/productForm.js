// Between the API's shape (centimes, lists) and what is typed in the form (dirhams, comma lists).
import { toCents } from '@jasmina/shared';

const text = () => ({ fr: '', ar: '', en: '' });
const joined = (list) => list.join(', ');
const split = (value) =>
  value
    .split(',')
    .map((word) => word.trim())
    .filter(Boolean);
const dirhams = (cents) => (cents === null || cents === undefined ? '' : String(cents / 100));
const number = (value) => (value === '' || value === null ? null : Number(value));

export const emptyVariant = () => ({
  label: '',
  sizeMl: '',
  price: '',
  compareAt: '',
  stock: '0',
  previousStock: null,
  active: true,
});

export const emptyProduct = () => ({
  name: '',
  slug: '',
  brandId: null,
  categoryId: null,
  collectionIds: [],
  gender: null,
  type: 'decant',
  concentration: null,
  family: '',
  familyKeys: [],
  notes: { top: '', heart: '', base: '' },
  launchYear: '',
  perfumers: '',
  shortDescription: text(),
  description: text(),
  images: [],
  variants: [emptyVariant()],
  featured: false,
  active: true,
  seo: { title: text(), description: text(), noindex: false },
});

export const toForm = (product) => ({
  ...product,
  notes: {
    top: joined(product.notes.top),
    heart: joined(product.notes.heart),
    base: joined(product.notes.base),
  },
  launchYear: product.launchYear ?? '',
  perfumers: joined(product.perfumers),
  variants: product.variants.map(({ priceCents, compareAtPriceCents, sizeMl, stock, ...variant }) => ({
    ...variant,
    sizeMl: sizeMl ?? '',
    price: dirhams(priceCents),
    compareAt: dirhams(compareAtPriceCents),
    stock: String(stock),
  })),
});

/** Throws a RangeError when a price is not a number. */
export const fromForm = (form) => ({
  ...form,
  notes: {
    top: split(form.notes.top),
    heart: split(form.notes.heart),
    base: split(form.notes.base),
  },
  launchYear: number(form.launchYear),
  perfumers: split(form.perfumers),
  variants: form.variants.map(({ price, compareAt, sizeMl, stock, ...variant }) => ({
    ...variant,
    sizeMl: number(sizeMl),
    priceCents: toCents(price) ?? -1,
    compareAtPriceCents: toCents(compareAt),
    // An emptied box is a mistake to point out, not a stock of zero.
    stock: stock.trim() === '' ? null : Number(stock),
  })),
});
