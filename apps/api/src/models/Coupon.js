import { COUPON_TYPES } from '@jasmina/shared';
import { Schema, cents, defineModel } from './common.js';

const schema = new Schema(
  {
    code: { type: String, required: true, unique: true, trim: true, uppercase: true, maxlength: 40 },
    type: { type: String, enum: COUPON_TYPES, required: true },
    /** percent: 1 to 100. fixed: centimes. */
    value: { type: Number, required: true, min: 1, validate: Number.isInteger },
    minSubtotalCents: cents({ default: 0 }),
    startsAt: Date,
    endsAt: Date,
    maxUses: { type: Number, min: 1 },
    usedCount: { type: Number, default: 0, min: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

schema.pre('validate', function () {
  if (this.type === 'percent' && this.value > 100) this.invalidate('value', 'A percentage cannot exceed 100');
  if (this.startsAt && this.endsAt && this.endsAt <= this.startsAt) {
    this.invalidate('endsAt', 'End date must be after start date');
  }
});

export const Coupon = defineModel('Coupon', schema);
