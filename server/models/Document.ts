import mongoose, { Schema, Document as MongoDocument } from 'mongoose';
import { Document } from '@shared/schema';

interface IDocument extends Document, MongoDocument {}

const documentSchema = new Schema<IDocument>({
  userId: { type: String, required: true, ref: 'User' },
  name: { type: String, required: true },
  type: { 
    type: String, 
    required: true, 
    enum: ['aadhaar', 'pan', 'passport', 'driving_license', 'birth_certificate', 'income_certificate', 'caste_certificate', 'domicile', 'other'] 
  },
  fileUrl: { type: String, required: true },
  fileSize: { type: Number, required: true },
  mimeType: { type: String, required: true },
  isVerified: { type: Boolean, default: false },
  verifiedBy: { type: String, ref: 'Official' },
  expiryDate: { type: Date },
  tags: [{ type: String }]
}, {
  timestamps: true
});

export const DocumentModel = mongoose.model<IDocument>('Document', documentSchema);
