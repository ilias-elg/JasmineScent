import mongoose from 'mongoose';

const { Schema } = mongoose;

/** Text stored per language so Arabic and English can be added without a migration. */
export const localized = ({ required = false, maxlength = 20_000 } = {}) => ({
  type: new Schema(
    {
      fr: { type: String, trim: true, maxlength, default: '', ...(required && { required: true }) },
      ar: { type: String, trim: true, maxlength, default: '' },
      en: { type: String, trim: true, maxlength, default: '' },
    },
    { _id: false },
  ),
  default: () => ({}),
  ...(required && { required: true }),
});

export const imageSchema = new Schema(
  {
    url: { type: String, required: true, trim: true },
    alt: localized({ maxlength: 300 }),
    width: Number,
    height: Number,
    /** Cloudinary public id, once uploaded. */
    publicId: String,
    /** Where an imported image came from. */
    sourceUrl: String,
  },
  { _id: false },
);

export const seoSchema = new Schema(
  {
    title: localized({ maxlength: 200 }),
    description: localized({ maxlength: 500 }),
    ogImage: String,
    noindex: { type: Boolean, default: false },
  },
  { _id: false },
);

export const slugField = {
  type: String,
  required: true,
  unique: true,
  trim: true,
  lowercase: true,
  match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
};

/** Integer centimes. See packages/shared/src/money.js. */
export const cents = (options = {}) => ({
  type: Number,
  min: 0,
  validate: {
    validator: (v) => v === null || v === undefined || Number.isInteger(v),
    message: '{PATH} must be integer centimes',
  },
  ...options,
});

export const emailField = (options = {}) => ({
  type: String,
  trim: true,
  lowercase: true,
  maxlength: 254,
  match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  ...options,
});

export const defineModel = (name, schema) => mongoose.models[name] ?? mongoose.model(name, schema);
export { Schema };
