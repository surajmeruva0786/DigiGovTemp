import mongoose, { Schema, Document } from 'mongoose';
import { Complaint } from '@shared/schema';

interface IComplaint extends Complaint, Document {}

const coordinatesSchema = new Schema({
  lat: { type: Number, required: true },
  lng: { type: Number, required: true }
});

const locationSchema = new Schema({
  address: { type: String, required: true },
  city: { type: String, required: true },
  state: { type: String, required: true },
  coordinates: coordinatesSchema
});

const complaintSchema = new Schema<IComplaint>({
  userId: { type: String, required: true, ref: 'User' },
  title: { type: String, required: true, minlength: 5 },
  description: { type: String, required: true, minlength: 20 },
  category: { 
    type: String, 
    required: true, 
    enum: ['water', 'electricity', 'roads', 'sanitation', 'public_transport', 'healthcare', 'education', 'other'] 
  },
  priority: { 
    type: String, 
    enum: ['low', 'medium', 'high', 'urgent'], 
    default: 'medium' 
  },
  status: { 
    type: String, 
    enum: ['pending', 'in_progress', 'resolved', 'rejected'], 
    default: 'pending' 
  },
  location: { type: locationSchema, required: true },
  attachments: [{ type: String }],
  assignedTo: { type: String, ref: 'Official' },
  resolution: { type: String },
  voiceRecording: { type: String }
}, {
  timestamps: true
});

export const ComplaintModel = mongoose.model<IComplaint>('Complaint', complaintSchema);
