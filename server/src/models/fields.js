// Field settings shared by many models
import mongoose from 'mongoose';

export const ref = (model, required = true) => ({
  type: mongoose.Schema.Types.ObjectId,
  ref: model,
  required,
});
export const text = { type: String, required: true, trim: true };
export const direction = { type: String, enum: ['to_university', 'from_university'], required: true };
