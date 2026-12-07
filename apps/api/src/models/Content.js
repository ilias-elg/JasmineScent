import { HOME_SECTION_TYPES } from '@jasmina/shared';
import { Schema, defineModel, localized, seoSchema } from './common.js';

export const CONTENT_KINDS = ['home', 'page', 'faq'];

const sectionSchema = new Schema({
  type: { type: String, required: true, enum: HOME_SECTION_TYPES },
  enabled: { type: Boolean, default: true },
  position: { type: Number, default: 0 },
  eyebrow: localized({ maxlength: 120 }),
  title: localized({ maxlength: 200 }),
  text: localized({ maxlength: 5000 }),
  ctaLabel: localized({ maxlength: 60 }),
  ctaHref: { type: String, trim: true, default: '' },
  /** Section-specific fields (images, items, linked collection). */
  data: { type: Schema.Types.Mixed, default: () => ({}) },
});

const schema = new Schema(
  {
    /** "home", "faq", "page:about", "page:shipping"... */
    key: { type: String, required: true, unique: true, trim: true, lowercase: true },
    kind: { type: String, required: true, enum: CONTENT_KINDS },
    title: localized({ maxlength: 200 }),
    body: localized({ maxlength: 50_000 }),
    sections: [sectionSchema],
    faq: [{ question: localized({ maxlength: 300 }), answer: localized({ maxlength: 3000 }) }],
    published: { type: Boolean, default: false },
    /** True while the text is seed sample copy the owner has not confirmed. */
    isSample: { type: Boolean, default: false },
    seo: { type: seoSchema, default: () => ({}) },
  },
  { timestamps: true },
);
schema.index({ kind: 1, published: 1 });

export const Content = defineModel('Content', schema);
