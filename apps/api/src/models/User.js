import { USER_ROLES } from '@jasmina/shared';
import { Schema, defineModel, emailField } from './common.js';

const schema = new Schema(
  {
    // Sparse: an account can exist before its first Google sign-in.
    googleId: { type: String, unique: true, sparse: true },
    email: emailField({ required: true, unique: true }),
    name: { type: String, trim: true, maxlength: 100, default: '' },
    avatarUrl: String,
    role: { type: String, enum: USER_ROLES, default: 'customer' },
    phone: String,
    city: { type: String, trim: true, maxlength: 80 },
    address: { type: String, trim: true, maxlength: 300 },
    lastLoginAt: Date,
  },
  { timestamps: true },
);
schema.index({ role: 1, createdAt: -1 });

export const User = defineModel('User', schema);
