import { Schema, defineModel, emailField } from './common.js';

const schema = new Schema({ email: emailField({ required: true, unique: true }) }, { timestamps: true });

export const NewsletterSubscriber = defineModel('NewsletterSubscriber', schema);
