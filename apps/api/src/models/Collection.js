import { Schema, defineModel, imageSchema, localized, seoSchema, slugField } from './common.js';

/** A curated, ordered list of products. */
const schema = new Schema(
  {
    name: localized({ required: true, maxlength: 150 }),
    slug: slugField,
    description: localized(),
    image: imageSchema,
    products: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
    position: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    seo: { type: seoSchema, default: () => ({}) },
  },
  { timestamps: true },
);
schema.index({ active: 1, position: 1 });
schema.index({ products: 1 });

export const Collection = defineModel('Collection', schema);
