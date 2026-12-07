import { CURRENCY, PAYMENT_STATUSES } from '@jasmina/shared';
import { Schema, cents, defineModel } from './common.js';

const schema = new Schema(
  {
    order: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
    provider: { type: String, required: true, trim: true },
    amountCents: cents({ required: true }),
    currency: { type: String, default: CURRENCY, enum: [CURRENCY] },
    status: { type: String, enum: PAYMENT_STATUSES, default: 'pending' },
    providerReference: String,
    /** Payload of a provider callback, stored only after its signature has been verified. */
    verifiedPayload: Schema.Types.Mixed,
    verifiedAt: Date,
  },
  { timestamps: true },
);
schema.index({ order: 1 });
// One record per provider transaction, so a replayed callback cannot create a second payment.
schema.index(
  { provider: 1, providerReference: 1 },
  { unique: true, partialFilterExpression: { providerReference: { $exists: true } } },
);

export const Payment = defineModel('Payment', schema);
