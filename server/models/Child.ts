import mongoose, { Schema, Document } from 'mongoose';
import { Child } from '@shared/schema';

interface IChild extends Child, Document {}

const vaccinationSchema = new Schema({
  name: { type: String, required: true },
  date: { type: Date, required: true },
  dueDate: { type: Date },
  completed: { type: Boolean, required: true }
});

const attendanceSchema = new Schema({
  date: { type: Date, required: true },
  present: { type: Boolean, required: true },
  reason: { type: String }
});

const healthRecordSchema = new Schema({
  checkupDate: { type: Date, required: true },
  height: { type: Number },
  weight: { type: Number },
  notes: { type: String },
  doctorName: { type: String }
});

const childSchema = new Schema<IChild>({
  parentId: { type: String, required: true, ref: 'User' },
  name: { type: String, required: true, minlength: 2 },
  dateOfBirth: { type: Date, required: true },
  gender: { type: String, required: true, enum: ['male', 'female', 'other'] },
  aadhaarNumber: { type: String, length: 12 },
  schoolName: { type: String },
  schoolId: { type: String },
  class: { type: String },
  vaccinations: [vaccinationSchema],
  attendance: [attendanceSchema],
  healthRecords: [healthRecordSchema]
}, {
  timestamps: true
});

export const ChildModel = mongoose.model<IChild>('Child', childSchema);
