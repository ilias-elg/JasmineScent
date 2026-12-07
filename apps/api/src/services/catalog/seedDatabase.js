// Loads the imported catalog and sample content. Insert-only: re-running adds what is missing and never
// overwrites anything, so prices, stock and text edited in the admin are safe.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { slugify } from '@jasmina/shared';
import { API_ROOT } from '../../config/env.js';
import { Brand, Category, Collection, Content, Product, StoreSettings } from '../../models/index.js';
import { CATEGORY_BY_TYPE } from './parseShopify.js';
import { sampleContent, sampleSettings } from './sampleContent.js';

/** Public stock counts are unknown: available variants get this placeholder, sold-out ones get 0. */
export const PLACEHOLDER_STOCK = 10;

const imageDir = path.join(API_ROOT, 'seed-images');
const toImage = ({ sourceUrl, file, width, height }, alt) => ({
  url: existsSync(path.join(imageDir, file)) ? `/api/media/seed/${file}` : sourceUrl,
  sourceUrl,
  width,
  height,
  alt: { fr: alt },
});

async function insertIfMissing(Model, filter, build) {
  const existing = await Model.findOne(filter);
  if (existing) return { doc: existing, created: false };
  return { doc: await Model.create(build()), created: true };
}

export function toProductDocument(item, { brandId, categoryId }) {
  return {
    name: item.name,
    slug: item.slug,
    brand: brandId,
    brandName: item.brand ?? '',
    category: categoryId,
    gender: item.gender,
    type: item.type,
    concentration: item.concentration,
    family: item.family,
    familyKeys: item.familyKeys,
    notes: item.notes,
    launchYear: item.launchYear,
    perfumers: item.perfumers,
    description: { fr: item.description },
    publishedAt: item.publishedAt,
    images: item.images.map((image) => toImage(image, item.name)),
    variants: item.variants.map((v) => ({
      label: v.label,
      sizeMl: v.sizeMl,
      sku: `${item.slug}-${slugify(v.label)}`,
      priceCents: v.priceCents,
      compareAtPriceCents: v.compareAtPriceCents,
      stock: v.available ? PLACEHOLDER_STOCK : 0,
      stockIsPlaceholder: true,
    })),
    source: { provider: 'shopify', externalId: item.externalId, handle: item.handle, importedAt: new Date() },
  };
}

export async function seedDatabase(catalog) {
  const created = { brands: 0, categories: 0, products: 0, collections: 0, content: 0, settings: 0 };
  const count = (key, result) => {
    if (result.created) created[key] += 1;
    return result.doc;
  };

  const brandIds = new Map();
  for (const brand of catalog.brands) {
    const doc = count('brands', await insertIfMissing(Brand, { slug: brand.slug }, () => brand));
    brandIds.set(brand.name, doc._id);
  }

  const categoryIds = new Map();
  for (const [position, category] of Object.values(CATEGORY_BY_TYPE).entries()) {
    if (!catalog.categories.some((c) => c.slug === category.slug)) continue;
    const result = await insertIfMissing(Category, { slug: category.slug }, () => ({
      slug: category.slug,
      name: { fr: category.name },
      position,
    }));
    categoryIds.set(category.slug, count('categories', result)._id);
  }

  const productIds = new Map();
  const newProducts = new Set();
  for (const item of catalog.products) {
    const result = await insertIfMissing(
      Product,
      // By source id first, so a product renamed in the admin is not imported twice.
      { $or: [{ 'source.externalId': item.externalId }, { slug: item.slug }] },
      () =>
        toProductDocument(item, {
          brandId: brandIds.get(item.brand),
          categoryId: categoryIds.get(CATEGORY_BY_TYPE[item.type].slug),
        }),
    );
    productIds.set(item.slug, count('products', result)._id);
    if (result.created) newProducts.add(item.slug);
  }

  for (const collection of catalog.collections) {
    const result = await insertIfMissing(Collection, { slug: collection.slug }, () => ({
      slug: collection.slug,
      name: { fr: collection.name },
      description: { fr: collection.description },
      position: collection.position,
      ...(collection.image && { image: toImage(collection.image, collection.name) }),
      products: collection.productSlugs.map((slug) => productIds.get(slug)),
    }));
    count('collections', result);
    // Only brand new products join an existing collection; removals made in the admin stay removed.
    const additions = collection.productSlugs
      .filter((slug) => newProducts.has(slug))
      .map((s) => productIds.get(s));
    if (!result.created && additions.length) {
      await Collection.updateOne({ _id: result.doc._id }, { $addToSet: { products: { $each: additions } } });
    }
  }

  count('settings', await insertIfMissing(StoreSettings, { key: 'default' }, () => sampleSettings));
  for (const content of sampleContent) {
    count('content', await insertIfMissing(Content, { key: content.key }, () => content));
  }
  return created;
}
