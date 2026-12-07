import { CURRENCY, ORDER_STATUSES, PAYMENT_METHODS, PAYMENT_STATUSES } from '@jasmina/shared';
import { Schema, cents, defineModel, emailField } from './common.js';

// Items are snapshots: later product edits must not rewrite past orders.
const itemSchema = new Schema(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    variantId: { type: Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    brandName: String,
    variantLabel: { type: String, required: true },
    sku: String,
    image: String,
    unitPriceCents: cents({ required: true }),
    quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
    lineTotalCents: cents({ required: true }),
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    number: { type: String, required: true, unique: true },
    user: { type: Schema.Types.ObjectId, ref: 'User' },
    customer: {
      fullName: { type: String, required: true, trim: true, maxlength: 100 },
      email: emailField(),
      phone: { type: String, required: true, match: /^\+212[5-7]\d{8}$/ },
    },
    shippingAddress: {
      city: { type: String, required: true, trim: true, maxlength: 80 },
      address: { type: String, required: true, trim: true, maxlength: 300 },
      notes: { type: String, trim: true, maxlength: 500 },
    },
    items: { type: [itemSchema], validate: [(v) => v.length > 0, 'An order needs at least one item'] },
    currency: { type: String, default: CURRENCY, enum: [CURRENCY] },
    subtotalCents: cents({ required: true }),
    shippingCents: cents({ required: true }),
    discountCents: cents({ default: 0 }),
    totalCents: cents({ required: true }),
    couponCode: String,
    paymentMethod: { type: String, enum: PAYMENT_METHODS, required: true },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'unpaid' },
    status: { type: String, enum: ORDER_STATUSES, default: 'pending' },
    statusHistory: [
      {
        _id: false,
        status: { type: String, enum: ORDER_STATUSES, required: true },
        at: { type: Date, default: Date.now },
        by: { type: Schema.Types.ObjectId, ref: 'User' },
        note: { type: String, maxlength: 500 },
      },
    ],
    /** Set once cancelled or returned stock has been put back, so it cannot happen twice. */
    stockRestoredAt: Date,
    /** Hash of the token that lets a guest read their own order. */
    accessTokenHash: { type: String, select: false },
  },
  { timestamps: true },
);

orderSchema.pre('validate', function () {
  for (const item of this.items) {
    if (item.lineTotalCents !== item.unitPriceCents * item.quantity) {
      this.invalidate('items', 'Line total does not match unit price and quantity');
    }
  }
  const subtotal = this.items.reduce((sum, item) => sum + item.lineTotalCents, 0);
  if (this.subtotalCents !== subtotal) this.invalidate('subtotalCents', 'Subtotal does not match items');
  if (this.totalCents !== this.subtotalCents + this.shippingCents - this.discountCents) {
    this.invalidate('totalCents', 'Total does not match subtotal, shipping and discount');
  }
});

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ 'customer.email': 1 });
orderSchema.index({ 'customer.phone': 1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });

export const Order = defineModel('Order', orderSchema);
