import { Schema, defineModel, emailField } from './common.js';

const schema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: emailField({ required: true }),
    phone: String,
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    handled: { type: Boolean, default: false },
  },
  { timestamps: true },
);
schema.index({ handled: 1, createdAt: -1 });

export const ContactMessage = defineModel('ContactMessage', schema);
