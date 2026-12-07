import { LOCALES } from '@jasmina/shared';
import { Schema, cents, defineModel, localized } from './common.js';

/** Single document holding everything the owner can change about the shop. */
const schema = new Schema(
  {
    key: { type: String, default: 'default', enum: ['default'], unique: true },
    /** Languages the shop is offered in. French is always one. */
    languages: { type: [{ type: String, enum: LOCALES }], default: () => ['fr'] },
    storeName: { type: String, required: true, trim: true, maxlength: 100 },
    contact: {
      email: { type: String, trim: true, default: '' },
      phone: { type: String, trim: true, default: '' },
      whatsapp: { type: String, trim: true, default: '' },
      address: localized({ maxlength: 300 }),
    },
    social: {
      instagram: { type: String, default: '' },
      facebook: { type: String, default: '' },
      tiktok: { type: String, default: '' },
    },
    shipping: {
      defaultFeeCents: cents({ default: 0 }),
      freeThresholdCents: cents(),
      cityFees: [
        {
          _id: false,
          city: { type: String, required: true, trim: true },
          feeCents: cents({ required: true }),
        },
      ],
      deliveryEstimate: localized({ maxlength: 200 }),
    },
    payments: {
      codEnabled: { type: Boolean, default: true },
      onlineEnabled: { type: Boolean, default: false },
    },
    /** Main menu, in order. */
    navigation: [{ _id: false, label: localized({ maxlength: 60 }), href: { type: String, required: true } }],
    announcement: {
      enabled: { type: Boolean, default: false },
      messages: [localized({ maxlength: 200 })],
    },
    seo: {
      titleTemplate: { type: String, default: '%s | Jasmina Scent' },
      defaultTitle: localized({ maxlength: 200 }),
      defaultDescription: localized({ maxlength: 500 }),
      ogImage: String,
      googleVerification: String,
      bingVerification: String,
      aiCrawlers: [
        { _id: false, agent: { type: String, required: true }, allow: { type: Boolean, default: true } },
      ],
    },
    /** Settings still holding sample values that the owner has to confirm. */
    needsConfirmation: [String],
  },
  { timestamps: true },
);

schema.statics.getCurrent = function () {
  return this.findOne({ key: 'default' });
};

export const StoreSettings = defineModel('StoreSettings', schema);
