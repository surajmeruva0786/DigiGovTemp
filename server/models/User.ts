import mongoose, { Schema, Document } from 'mongoose';
import { User } from '@shared/schema';

interface IUser extends User, Document {}

const addressSchema = new Schema({
  street: { type: String, required: true },
  city: { type: String, required: true },
  state: { type: String, required: true },
  pincode: { type: String, required: true, length: 6 }
});

const userSchema = new Schema<IUser>({
  username: { type: String, required: true, unique: true, minlength: 3 },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true, minlength: 6 },
  aadhaarNumber: { type: String, required: true, unique: true, length: 12 },
  phoneNumber: { type: String, required: true, unique: true, length: 10 },
  name: { type: String, required: true, minlength: 2 },
  address: { type: addressSchema, required: true },
  isVerified: { type: Boolean, default: false },
  otpVerified: { type: Boolean, default: false },
  biometricEnabled: { type: Boolean, default: false },
  pinEnabled: { type: Boolean, default: false },
  pin: { type: String, length: 4 }
}, {
  timestamps: true
});

export const UserModel = mongoose.model<IUser>('User', userSchema);
