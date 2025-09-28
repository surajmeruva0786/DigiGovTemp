import mongoose, { Schema, Document } from 'mongoose';
import { Scheme } from '@shared/schema';

interface IScheme extends Scheme, Document {}

const ageGroupSchema = new Schema({
  min: { type: Number },
  max: { type: Number }
});

const contactInfoSchema = new Schema({
  phone: { type: String },
  email: { type: String },
  address: { type: String }
});

const schemeSchema = new Schema<IScheme>({
  name: { type: String, required: true },
  description: { type: String, required: true },
  eligibilityCriteria: [{ type: String, required: true }],
  benefitAmount: { type: Number },
  benefitType: { 
    type: String, 
    required: true, 
    enum: ['financial', 'service', 'subsidy', 'certificate'] 
  },
  category: { 
    type: String, 
    required: true, 
    enum: ['education', 'healthcare', 'housing', 'employment', 'agriculture', 'social_security', 'women_empowerment', 'senior_citizen'] 
  },
  targetStates: [{ type: String }],
  ageGroup: ageGroupSchema,
  incomeLimit: { type: Number },
  applicationDeadline: { type: Date },
  documentsRequired: [{ type: String, required: true }],
  applicationProcess: { type: String, required: true },
  officialWebsite: { type: String },
  contactInfo: contactInfoSchema,
  isActive: { type: Boolean, default: true },
  aiKeywords: [{ type: String }]
}, {
  timestamps: true
});

export const SchemeModel = mongoose.model<IScheme>('Scheme', schemeSchema);
