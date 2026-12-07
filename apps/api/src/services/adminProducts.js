// Creating and editing products from the admin.
import { slugify } from '@jasmina/shared';
import mongoose from 'mongoose';
import { Brand, Collection, Product } from '../models/index.js';
import { HttpError } from '../utils/errors.js';

function mergeVariant(input, current, slug) {
  const { previousStock, stock, ...fields } = input;
  delete fields.id;
  // Apply the editor's change on top of today's figure, so orders placed meanwhile still count.
  const nextStock =
    current && previousStock !== null && previousStock !== undefined
      ? Math.max(0, current.stock + stock - previousStock)
      : stock;
  return {
    ...(current && { _id: current._id }),
    ...fields,
    sizeMl: fields.sizeMl ?? undefined,
    compareAtPriceCents: fields.compareAtPriceCents ?? undefined,
    sku: current?.sku || `${slug}-${slugify(fields.label)}`,
    stock: nextStock,
    stockIsPlaceholder: Boolean(current?.stockIsPlaceholder) && stock === (previousStock ?? stock),
  };
}

export async function saveProduct(input, id) {
  const { brandId, categoryId, collectionIds, variants, slug: wantedSlug, ...fields } = input;
  let saved;
  await mongoose.connection.transaction(async (session) => {
    const product = id
      ? await Product.findById(id).select('+searchName +searchText').session(session)
      : new Product();
    if (!product) throw new HttpError(404, 'product_not_found', 'Produit introuvable');
    const slug = wantedSlug || product.slug || slugify(input.name);
    const brand = brandId ? await Brand.findById(brandId).session(session) : null;
    const current = new Map(product.variants.map((v) => [String(v._id), v]));
    const nextVariants = variants.map((v) => mergeVariant(v, current.get(v.id), slug));

    product.set({
      ...fields,
      slug,
      brand: brand?._id,
      brandName: brand?.name ?? '',
      category: categoryId ?? undefined,
      gender: fields.gender ?? undefined,
      concentration: fields.concentration ?? undefined,
      launchYear: fields.launchYear ?? undefined,
      // The editor has no field for the sharing picture: keep the stored one.
      seo: { ...fields.seo, ogImage: product.seo?.ogImage },
      variants: nextVariants,
    });
    await product.save({ session });
    await Collection.updateMany(
      { _id: { $in: collectionIds } },
      { $addToSet: { products: product._id } },
      { session },
    );
    await Collection.updateMany(
      { _id: { $nin: collectionIds } },
      { $pull: { products: product._id } },
      { session },
    );
    saved = product;
  });
  return saved;
}
