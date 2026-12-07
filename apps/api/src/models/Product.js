import { CONCENTRATIONS, FAMILY_KEYS, GENDERS, PRODUCT_TYPES, foldText } from '@jasmina/shared';
import { Schema, cents, defineModel, imageSchema, localized, seoSchema, slugField } from './common.js';

const variantSchema = new Schema({
  label: { type: String, required: true, trim: true, maxlength: 60 },
  sizeMl: { type: Number, min: 0 },
  sku: { type: String, trim: true, uppercase: true, maxlength: 120 },
  priceCents: cents({ required: true }),
  compareAtPriceCents: cents(),
  stock: { type: Number, required: true, min: 0, default: 0, validate: Number.isInteger },
  /** True while the stock figure is an import placeholder rather than a real count. */
  stockIsPlaceholder: { type: Boolean, default: false },
  active: { type: Boolean, default: true },
});

const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 200 },
    slug: slugField,
    brand: { type: Schema.Types.ObjectId, ref: 'Brand' },
    /** Copy of the brand name, for text search. */
    brandName: { type: String, trim: true, default: '' },
    category: { type: Schema.Types.ObjectId, ref: 'Category' },
    gender: { type: String, enum: GENDERS },
    type: { type: String, enum: PRODUCT_TYPES, required: true },
    concentration: { type: String, enum: CONCENTRATIONS },
    /** Fragrance family as written, e.g. "Oriental Boisé". */
    family: { type: String, trim: true, default: '' },
    familyKeys: [{ type: String, enum: FAMILY_KEYS }],
    notes: {
      top: [{ type: String, trim: true }],
      heart: [{ type: String, trim: true }],
      base: [{ type: String, trim: true }],
    },
    launchYear: { type: Number, min: 1700, max: 2200 },
    perfumers: [{ type: String, trim: true }],
    shortDescription: localized({ maxlength: 500 }),
    description: localized(),
    images: [imageSchema],
    variants: [variantSchema],
    faq: [{ _id: false, question: localized({ maxlength: 300 }), answer: localized({ maxlength: 3000 }) }],
    featured: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
    seo: { type: seoSchema, default: () => ({}) },
    // Derived from active variants so lists can filter and sort without unwinding.
    // The inventory service must call refreshAvailability() after atomic stock updates.
    minPriceCents: cents({ default: 0 }),
    maxPriceCents: cents({ default: 0 }),
    inStock: { type: Boolean, default: false },
    salesCount: { type: Number, default: 0, min: 0 },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
    /** When the product first went on sale; drives "newest". */
    publishedAt: { type: Date, default: Date.now },
    // Accent-free copies for search, rebuilt on save. searchName ranks above searchText.
    searchName: { type: String, default: '', select: false },
    searchText: { type: String, default: '', select: false },
    source: {
      provider: String,
      externalId: String,
      handle: String,
      importedAt: Date,
    },
  },
  { timestamps: true },
);

export function summarizeVariants(variants) {
  const active = variants.filter((v) => v.active);
  const prices = active.map((v) => v.priceCents).filter(Number.isInteger);
  return {
    minPriceCents: prices.length ? Math.min(...prices) : 0,
    maxPriceCents: prices.length ? Math.max(...prices) : 0,
    inStock: active.some((v) => v.stock > 0),
  };
}

productSchema.pre('validate', function () {
  Object.assign(this, summarizeVariants(this.variants));
  // A partially loaded document must not rebuild the search fields from missing values.
  if (this.isNew || this.isSelected('notes')) {
    this.searchName = foldText(`${this.name} ${this.brandName}`);
    const notes = [this.notes?.top, this.notes?.heart, this.notes?.base].flatMap((n) => n ?? []);
    this.searchText = foldText([this.searchName, this.family, ...notes].join(' '));
  }
  if (this.active && this.variants.length === 0) {
    this.invalidate('variants', 'An active product needs at least one variant');
  }
  const skus = this.variants.map((v) => v.sku).filter(Boolean);
  if (new Set(skus).size !== skus.length) this.invalidate('variants', 'Variant SKUs must be unique');
});

productSchema.statics.refreshAvailability = async function (productId, { session } = {}) {
  const product = await this.findById(productId, { variants: 1 }).session(session ?? null);
  if (!product) return;
  await this.updateOne({ _id: productId }, { $set: summarizeVariants(product.variants) }, { session });
};

productSchema.index({ brand: 1, active: 1 });
productSchema.index({ category: 1, active: 1 });
productSchema.index({ active: 1, gender: 1, inStock: -1 });
productSchema.index({ active: 1, type: 1, inStock: -1 });
productSchema.index({ active: 1, familyKeys: 1 });
productSchema.index({ active: 1, inStock: -1, minPriceCents: 1 });
productSchema.index({ active: 1, featured: 1 });
productSchema.index({ active: 1, salesCount: -1 });
productSchema.index(
  { 'variants.sku': 1 },
  { unique: true, partialFilterExpression: { 'variants.sku': { $exists: true } } },
);
productSchema.index(
  { 'source.provider': 1, 'source.externalId': 1 },
  { unique: true, partialFilterExpression: { 'source.externalId': { $exists: true } } },
);
productSchema.index({ active: 1, publishedAt: -1 });

export const Product = defineModel('Product', productSchema);
