import { z } from "zod";
import { 
  pgTable, 
  varchar, 
  text, 
  boolean, 
  timestamp, 
  json, 
  integer, 
  serial,
  decimal,
  date
} from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { relations } from "drizzle-orm";

// Drizzle Table Definitions
export const users = pgTable("users", {
  id: varchar("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  username: varchar("username").notNull().unique(),
  email: varchar("email").notNull().unique(),
  password: varchar("password").notNull(),
  aadhaarNumber: varchar("aadhaar_number", { length: 12 }).notNull().unique(),
  phoneNumber: varchar("phone_number", { length: 10 }).notNull(),
  name: varchar("name").notNull(),
  address: json("address").$type<{
    street: string;
    city: string;
    state: string;
    pincode: string;
  }>().notNull(),
  isVerified: boolean("is_verified").default(false).notNull(),
  otpVerified: boolean("otp_verified").default(false).notNull(),
  biometricEnabled: boolean("biometric_enabled").default(false).notNull(),
  pinEnabled: boolean("pin_enabled").default(false).notNull(),
  pin: varchar("pin", { length: 4 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});

export const officials = pgTable("officials", {
  id: varchar("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  employeeId: varchar("employee_id").notNull().unique(),
  name: varchar("name").notNull(),
  email: varchar("email").notNull().unique(),
  department: varchar("department").notNull(),
  designation: varchar("designation").notNull(),
  phoneNumber: varchar("phone_number", { length: 10 }).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});

export const complaints = pgTable("complaints", {
  id: varchar("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: varchar("user_id").notNull().references(() => users.id),
  title: varchar("title").notNull(),
  description: text("description").notNull(),
  category: varchar("category", { 
    enum: ['water', 'electricity', 'roads', 'sanitation', 'public_transport', 'healthcare', 'education', 'other'] 
  }).notNull(),
  priority: varchar("priority", { 
    enum: ['low', 'medium', 'high', 'urgent'] 
  }).default('medium').notNull(),
  status: varchar("status", { 
    enum: ['pending', 'in_progress', 'resolved', 'rejected'] 
  }).default('pending').notNull(),
  location: json("location").$type<{
    address: string;
    city: string;
    state: string;
    coordinates?: {
      lat: number;
      lng: number;
    };
  }>().notNull(),
  attachments: json("attachments").$type<string[]>().default([]).notNull(),
  assignedTo: varchar("assigned_to").references(() => officials.id),
  resolution: text("resolution"),
  voiceRecording: varchar("voice_recording"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});

export const children = pgTable("children", {
  id: varchar("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  parentId: varchar("parent_id").notNull().references(() => users.id),
  name: varchar("name").notNull(),
  dateOfBirth: date("date_of_birth").notNull(),
  gender: varchar("gender", { enum: ['male', 'female', 'other'] }).notNull(),
  aadhaarNumber: varchar("aadhaar_number", { length: 12 }),
  schoolName: varchar("school_name"),
  schoolId: varchar("school_id"),
  class: varchar("class"),
  vaccinations: json("vaccinations").$type<Array<{
    name: string;
    date: Date;
    dueDate?: Date;
    completed: boolean;
  }>>().default([]).notNull(),
  attendance: json("attendance").$type<Array<{
    date: Date;
    present: boolean;
    reason?: string;
  }>>().default([]).notNull(),
  healthRecords: json("health_records").$type<Array<{
    checkupDate: Date;
    height?: number;
    weight?: number;
    notes?: string;
    doctorName?: string;
  }>>().default([]).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});

export const documents = pgTable("documents", {
  id: varchar("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: varchar("user_id").notNull().references(() => users.id),
  name: varchar("name").notNull(),
  type: varchar("type", { 
    enum: ['aadhaar', 'pan', 'passport', 'driving_license', 'birth_certificate', 'income_certificate', 'caste_certificate', 'domicile', 'other'] 
  }).notNull(),
  fileUrl: varchar("file_url").notNull(),
  fileSize: integer("file_size").notNull(),
  mimeType: varchar("mime_type").notNull(),
  isVerified: boolean("is_verified").default(false).notNull(),
  verifiedBy: varchar("verified_by").references(() => officials.id),
  expiryDate: date("expiry_date"),
  tags: json("tags").$type<string[]>().default([]).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});

export const schemes = pgTable("schemes", {
  id: varchar("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: varchar("name").notNull(),
  description: text("description").notNull(),
  eligibilityCriteria: json("eligibility_criteria").$type<string[]>().notNull(),
  benefitAmount: decimal("benefit_amount"),
  benefitType: varchar("benefit_type", { 
    enum: ['financial', 'service', 'subsidy', 'certificate'] 
  }).notNull(),
  category: varchar("category", { 
    enum: ['education', 'healthcare', 'housing', 'employment', 'agriculture', 'social_security', 'women_empowerment', 'senior_citizen'] 
  }).notNull(),
  targetStates: json("target_states").$type<string[]>().default([]).notNull(),
  ageGroup: json("age_group").$type<{
    min?: number;
    max?: number;
  }>(),
  incomeLimit: decimal("income_limit"),
  applicationDeadline: date("application_deadline"),
  documentsRequired: json("documents_required").$type<string[]>().notNull(),
  applicationProcess: text("application_process").notNull(),
  officialWebsite: varchar("official_website"),
  contactInfo: json("contact_info").$type<{
    phone?: string;
    email?: string;
    address?: string;
  }>(),
  isActive: boolean("is_active").default(true).notNull(),
  aiKeywords: json("ai_keywords").$type<string[]>().default([]).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});

export const payments = pgTable("payments", {
  id: varchar("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: varchar("user_id").notNull().references(() => users.id),
  type: varchar("type", { 
    enum: ['electricity', 'water', 'gas', 'mobile', 'broadband', 'property_tax', 'vehicle_tax', 'insurance', 'loan_emi', 'other'] 
  }).notNull(),
  amount: decimal("amount").notNull(),
  billNumber: varchar("bill_number").notNull(),
  dueDate: date("due_date").notNull(),
  paymentDate: date("payment_date"),
  status: varchar("status", { 
    enum: ['pending', 'paid', 'failed', 'refunded'] 
  }).default('pending').notNull(),
  paymentMethod: varchar("payment_method", { 
    enum: ['upi', 'card', 'netbanking', 'wallet'] 
  }),
  transactionId: varchar("transaction_id"),
  providerName: varchar("provider_name").notNull(),
  providerCode: varchar("provider_code").notNull(),
  billDetails: json("bill_details").$type<{
    consumerNumber: string;
    billingPeriod?: string;
    previousReading?: number;
    currentReading?: number;
    unitsConsumed?: number;
  }>(),
  reminderSent: boolean("reminder_sent").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull()
});

export const otps = pgTable("otps", {
  id: varchar("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: varchar("user_id").notNull().references(() => users.id),
  otp: varchar("otp", { length: 6 }).notNull(),
  type: varchar("type", { 
    enum: ['registration', 'login', 'payment', 'password_reset'] 
  }).notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  verified: boolean("verified").default(false).notNull(),
  attempts: integer("attempts").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull()
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  complaints: many(complaints),
  children: many(children),
  documents: many(documents),
  payments: many(payments),
  otps: many(otps)
}));

export const complaintsRelations = relations(complaints, ({ one }) => ({
  user: one(users, {
    fields: [complaints.userId],
    references: [users.id]
  }),
  assignedOfficial: one(officials, {
    fields: [complaints.assignedTo],
    references: [officials.id]
  })
}));

export const childrenRelations = relations(children, ({ one }) => ({
  parent: one(users, {
    fields: [children.parentId],
    references: [users.id]
  })
}));

export const documentsRelations = relations(documents, ({ one }) => ({
  user: one(users, {
    fields: [documents.userId],
    references: [users.id]
  }),
  verifiedByOfficial: one(officials, {
    fields: [documents.verifiedBy],
    references: [officials.id]
  })
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  user: one(users, {
    fields: [payments.userId],
    references: [users.id]
  })
}));

export const otpsRelations = relations(otps, ({ one }) => ({
  user: one(users, {
    fields: [otps.userId],
    references: [users.id]
  })
}));

export const officialsRelations = relations(officials, ({ many }) => ({
  assignedComplaints: many(complaints),
  verifiedDocuments: many(documents)
}));

// Address schema for nested JSON validation  
export const addressSchema = z.object({
  street: z.string().min(1),
  city: z.string().min(1),
  state: z.string().min(1),
  pincode: z.string().length(6)
});

// Location schema for complaints
export const locationSchema = z.object({
  address: z.string().min(1),
  city: z.string().min(1),
  state: z.string().min(1),
  coordinates: z.object({
    lat: z.number(),
    lng: z.number()
  }).optional()
});

// Vaccination schema
export const vaccinationSchema = z.object({
  name: z.string().min(1),
  date: z.date(),
  dueDate: z.date().optional(),
  completed: z.boolean()
});

// Attendance schema
export const attendanceSchema = z.object({
  date: z.date(),
  present: z.boolean(),
  reason: z.string().optional()
});

// Health record schema
export const healthRecordSchema = z.object({
  checkupDate: z.date(),
  height: z.number().positive().optional(),
  weight: z.number().positive().optional(),
  notes: z.string().optional(),
  doctorName: z.string().optional()
});

// Contact info schema
export const contactInfoSchema = z.object({
  phone: z.string().optional(),
  email: z.string().email().optional(),
  address: z.string().optional()
});

// Age group schema
export const ageGroupSchema = z.object({
  min: z.number().min(0).optional(),
  max: z.number().min(0).optional()
});

// Bill details schema
export const billDetailsSchema = z.object({
  consumerNumber: z.string().min(1),
  billingPeriod: z.string().optional(),
  previousReading: z.number().min(0).optional(),
  currentReading: z.number().min(0).optional(),
  unitsConsumed: z.number().min(0).optional()
});

// Zod Schemas with proper validation (derived from Drizzle tables but with constraints)
export const userSchema = createSelectSchema(users, {
  username: z.string().min(3),
  email: z.string().email(),
  password: z.string().min(6),
  aadhaarNumber: z.string().length(12),
  phoneNumber: z.string().length(10),
  name: z.string().min(2),
  address: addressSchema,
  pin: z.string().length(4).optional()
});

export const insertUserSchema = createInsertSchema(users, {
  username: z.string().min(3),
  email: z.string().email(),
  password: z.string().min(6),
  aadhaarNumber: z.string().length(12),
  phoneNumber: z.string().length(10),
  name: z.string().min(2),
  address: addressSchema,
  pin: z.string().length(4).optional()
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  isVerified: true,
  otpVerified: true
});

export const officialSchema = createSelectSchema(officials, {
  employeeId: z.string().min(1),
  name: z.string().min(2),
  email: z.string().email(),
  department: z.string().min(1),
  designation: z.string().min(1),
  phoneNumber: z.string().length(10)
});

export const insertOfficialSchema = createInsertSchema(officials, {
  employeeId: z.string().min(1),
  name: z.string().min(2),
  email: z.string().email(),
  department: z.string().min(1),
  designation: z.string().min(1),
  phoneNumber: z.string().length(10)
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export const complaintSchema = createSelectSchema(complaints, {
  title: z.string().min(5),
  description: z.string().min(20),
  location: locationSchema,
  attachments: z.array(z.string()).default([])
});

export const insertComplaintSchema = createInsertSchema(complaints, {
  title: z.string().min(5),
  description: z.string().min(20),
  location: locationSchema,
  attachments: z.array(z.string()).default([])
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  status: true,
  assignedTo: true,
  resolution: true
});

export const childSchema = createSelectSchema(children, {
  name: z.string().min(2),
  aadhaarNumber: z.string().length(12).optional(),
  vaccinations: z.array(vaccinationSchema).default([]),
  attendance: z.array(attendanceSchema).default([]),
  healthRecords: z.array(healthRecordSchema).default([])
});

export const insertChildSchema = createInsertSchema(children, {
  name: z.string().min(2),
  aadhaarNumber: z.string().length(12).optional(),
  vaccinations: z.array(vaccinationSchema).default([]),
  attendance: z.array(attendanceSchema).default([]),
  healthRecords: z.array(healthRecordSchema).default([])
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export const documentSchema = createSelectSchema(documents, {
  name: z.string().min(1),
  fileUrl: z.string().url(),
  fileSize: z.number().positive(),
  mimeType: z.string().min(1),
  tags: z.array(z.string()).default([])
});

export const insertDocumentSchema = createInsertSchema(documents, {
  name: z.string().min(1),
  fileUrl: z.string().url(),
  fileSize: z.number().positive(),
  mimeType: z.string().min(1),
  tags: z.array(z.string()).default([])
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  isVerified: true,
  verifiedBy: true
});

export const schemeSchema = createSelectSchema(schemes, {
  name: z.string().min(1),
  description: z.string().min(10),
  eligibilityCriteria: z.array(z.string().min(1)),
  benefitAmount: z.number().positive().optional(),
  targetStates: z.array(z.string()).default([]),
  ageGroup: ageGroupSchema.optional(),
  incomeLimit: z.number().positive().optional(),
  documentsRequired: z.array(z.string().min(1)),
  applicationProcess: z.string().min(10),
  officialWebsite: z.string().url().optional(),
  contactInfo: contactInfoSchema.optional(),
  aiKeywords: z.array(z.string()).default([])
});

export const insertSchemeSchema = createInsertSchema(schemes, {
  name: z.string().min(1),
  description: z.string().min(10),
  eligibilityCriteria: z.array(z.string().min(1)),
  benefitAmount: z.number().positive().optional(),
  targetStates: z.array(z.string()).default([]),
  ageGroup: ageGroupSchema.optional(),
  incomeLimit: z.number().positive().optional(),
  documentsRequired: z.array(z.string().min(1)),
  applicationProcess: z.string().min(10),
  officialWebsite: z.string().url().optional(),
  contactInfo: contactInfoSchema.optional(),
  aiKeywords: z.array(z.string()).default([])
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export const paymentSchema = createSelectSchema(payments, {
  amount: z.number().positive(),
  billNumber: z.string().min(1),
  providerName: z.string().min(1),
  providerCode: z.string().min(1),
  billDetails: billDetailsSchema.optional()
});

export const insertPaymentSchema = createInsertSchema(payments, {
  amount: z.number().positive(),
  billNumber: z.string().min(1),
  providerName: z.string().min(1),
  providerCode: z.string().min(1),
  billDetails: billDetailsSchema.optional()
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  paymentDate: true,
  transactionId: true,
  status: true
});

export const otpSchema = createSelectSchema(otps, {
  otp: z.string().length(6),
  attempts: z.number().min(0)
});

// Additional validation schemas
export const loginSchema = z.object({
  username: z.string(),
  password: z.string(),
  otp: z.string().length(6).optional()
});

export const registerSchema = insertUserSchema.extend({
  confirmPassword: z.string()
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"]
});

export const verifyOtpSchema = z.object({
  userId: z.string(),
  otp: z.string().length(6),
  type: z.enum(['registration', 'login', 'payment', 'password_reset'])
});

// Type exports
export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type RegisterUser = z.infer<typeof registerSchema>;
export type LoginUser = z.infer<typeof loginSchema>;

export type Official = typeof officials.$inferSelect;
export type InsertOfficial = typeof officials.$inferInsert;

export type Complaint = typeof complaints.$inferSelect;
export type InsertComplaint = typeof complaints.$inferInsert;

export type Child = typeof children.$inferSelect;
export type InsertChild = typeof children.$inferInsert;

export type Document = typeof documents.$inferSelect;
export type InsertDocument = typeof documents.$inferInsert;

export type Scheme = typeof schemes.$inferSelect;
export type InsertScheme = typeof schemes.$inferInsert;

export type Payment = typeof payments.$inferSelect;
export type InsertPayment = typeof payments.$inferInsert;

export type OTP = typeof otps.$inferSelect;
export type VerifyOTP = z.infer<typeof verifyOtpSchema>;