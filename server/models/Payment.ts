import mongoose, { Schema, Document } from 'mongoose';
import { Payment } from '@shared/schema';

interface IPayment extends Payment, Document {}

const billDetailsSchema = new Schema({
  consumerNumber: { type: String, required: true },
  billingPeriod: { type: String },
  previousReading: { type: Number },
  currentReading: { type: Number },
  unitsConsumed: { type: Number }
});

const paymentSchema = new Schema<IPayment>({
  userId: { type: String, required: true, ref: 'User' },
  type: { 
    type: String, 
    required: true, 
    enum: ['electricity', 'water', 'gas', 'mobile', 'broadband', 'property_tax', 'vehicle_tax', 'insurance', 'loan_emi', 'other'] 
  },
  amount: { type: Number, required: true, min: 0 },
  billNumber: { type: String, required: true },
  dueDate: { type: Date, required: true },
  paymentDate: { type: Date },
  status: { 
    type: String, 
    enum: ['pending', 'paid', 'failed', 'refunded'], 
    default: 'pending' 
  },
  paymentMethod: { 
    type: String, 
    enum: ['upi', 'card', 'netbanking', 'wallet'] 
  },
  transactionId: { type: String },
  providerName: { type: String, required: true },
  providerCode: { type: String, required: true },
  billDetails: billDetailsSchema,
  reminderSent: { type: Boolean, default: false }
}, {
  timestamps: true
});

export const PaymentModel = mongoose.model<IPayment>('Payment', paymentSchema);
