import { Schema, defineModel, imageSchema, localized, seoSchema, slugField } from './common.js';

const schema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    slug: slugField,
    description: localized(),
    image: imageSchema,
    position: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    seo: { type: seoSchema, default: () => ({}) },
  },
  { timestamps: true },
);
schema.index({ active: 1, position: 1, name: 1 });

export const Brand = defineModel('Brand', schema);
