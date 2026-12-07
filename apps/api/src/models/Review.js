import { Schema, defineModel } from './common.js';

const schema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User' },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
    text: { type: String, trim: true, maxlength: 2000, default: '' },
    approved: { type: Boolean, default: false },
  },
  { timestamps: true },
);
schema.index({ product: 1, approved: 1, createdAt: -1 });
schema.index({ approved: 1, createdAt: -1 });

export const Review = defineModel('Review', schema);
