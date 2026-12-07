import { Schema, defineModel } from './common.js';

const schema = new Schema({ _id: String, seq: { type: Number, default: 0 } }, { versionKey: false });

export const Counter = defineModel('Counter', schema);
