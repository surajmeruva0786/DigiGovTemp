import mongoose, { Schema, Document } from 'mongoose';
import { Official } from '@shared/schema';

interface IOfficial extends Official, Document {}

const officialSchema = new Schema<IOfficial>({
  employeeId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  department: { type: String, required: true },
  designation: { type: String, required: true },
  phoneNumber: { type: String, required: true, length: 10 },
  isActive: { type: Boolean, default: true }
}, {
  timestamps: true
});

export const OfficialModel = mongoose.model<IOfficial>('Official', officialSchema);
