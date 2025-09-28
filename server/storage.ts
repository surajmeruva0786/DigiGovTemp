import connectDB from './config/database';
import { UserModel } from './models/User';
import { OfficialModel } from './models/Official';
import { ComplaintModel } from './models/Complaint';
import { ChildModel } from './models/Child';
import { DocumentModel } from './models/Document';
import { SchemeModel } from './models/Scheme';
import { PaymentModel } from './models/Payment';
import { User, InsertUser, Official, InsertOfficial, Complaint, InsertComplaint, Child, InsertChild, Document, InsertDocument, Scheme, InsertScheme, Payment, InsertPayment } from '@shared/schema';

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: Partial<User>): Promise<User | undefined>;
  
  // Official operations
  getOfficial(id: string): Promise<Official | undefined>;
  createOfficial(official: InsertOfficial): Promise<Official>;
  
  // Complaint operations
  getComplaint(id: string): Promise<Complaint | undefined>;
  createComplaint(complaint: InsertComplaint): Promise<Complaint>;
  getUserComplaints(userId: string): Promise<Complaint[]>;
  updateComplaint(id: string, complaint: Partial<Complaint>): Promise<Complaint | undefined>;
  
  // Child operations
  getChild(id: string): Promise<Child | undefined>;
  createChild(child: InsertChild): Promise<Child>;
  getUserChildren(userId: string): Promise<Child[]>;
  updateChild(id: string, child: Partial<Child>): Promise<Child | undefined>;
  
  // Document operations
  getDocument(id: string): Promise<Document | undefined>;
  createDocument(document: InsertDocument): Promise<Document>;
  getUserDocuments(userId: string): Promise<Document[]>;
  updateDocument(id: string, document: Partial<Document>): Promise<Document | undefined>;
  deleteDocument(id: string): Promise<void>;
  
  // Scheme operations
  getScheme(id: string): Promise<Scheme | undefined>;
  createScheme(scheme: InsertScheme): Promise<Scheme>;
  getAllSchemes(): Promise<Scheme[]>;
  searchSchemes(query: string): Promise<Scheme[]>;
  
  // Payment operations
  getPayment(id: string): Promise<Payment | undefined>;
  createPayment(payment: InsertPayment): Promise<Payment>;
  getUserPayments(userId: string): Promise<Payment[]>;
  updatePayment(id: string, payment: Partial<Payment>): Promise<Payment | undefined>;
}

export class MongoDBStorage implements IStorage {
  constructor() {
    connectDB();
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const user = await UserModel.findById(id);
    return user ? this.transformUser(user) : undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const user = await UserModel.findOne({
      $or: [
        { username },
        { email: username },
        { phoneNumber: username }
      ]
    });
    return user ? this.transformUser(user) : undefined;
  }

  async createUser(user: InsertUser): Promise<User> {
    const newUser = new UserModel(user);
    await newUser.save();
    return this.transformUser(newUser);
  }

  async updateUser(id: string, user: Partial<User>): Promise<User | undefined> {
    const updatedUser = await UserModel.findByIdAndUpdate(id, user, { new: true });
    return updatedUser ? this.transformUser(updatedUser) : undefined;
  }

  // Official operations
  async getOfficial(id: string): Promise<Official | undefined> {
    const official = await OfficialModel.findById(id);
    return official ? this.transformOfficial(official) : undefined;
  }

  async createOfficial(official: InsertOfficial): Promise<Official> {
    const newOfficial = new OfficialModel(official);
    await newOfficial.save();
    return this.transformOfficial(newOfficial);
  }

  // Complaint operations
  async getComplaint(id: string): Promise<Complaint | undefined> {
    const complaint = await ComplaintModel.findById(id);
    return complaint ? this.transformComplaint(complaint) : undefined;
  }

  async createComplaint(complaint: InsertComplaint): Promise<Complaint> {
    const newComplaint = new ComplaintModel(complaint);
    await newComplaint.save();
    return this.transformComplaint(newComplaint);
  }

  async getUserComplaints(userId: string): Promise<Complaint[]> {
    const complaints = await ComplaintModel.find({ userId }).sort({ createdAt: -1 });
    return complaints.map(c => this.transformComplaint(c));
  }

  async updateComplaint(id: string, complaint: Partial<Complaint>): Promise<Complaint | undefined> {
    const updatedComplaint = await ComplaintModel.findByIdAndUpdate(id, complaint, { new: true });
    return updatedComplaint ? this.transformComplaint(updatedComplaint) : undefined;
  }

  // Child operations
  async getChild(id: string): Promise<Child | undefined> {
    const child = await ChildModel.findById(id);
    return child ? this.transformChild(child) : undefined;
  }

  async createChild(child: InsertChild): Promise<Child> {
    const newChild = new ChildModel(child);
    await newChild.save();
    return this.transformChild(newChild);
  }

  async getUserChildren(userId: string): Promise<Child[]> {
    const children = await ChildModel.find({ parentId: userId }).sort({ createdAt: -1 });
    return children.map(c => this.transformChild(c));
  }

  async updateChild(id: string, child: Partial<Child>): Promise<Child | undefined> {
    const updatedChild = await ChildModel.findByIdAndUpdate(id, child, { new: true });
    return updatedChild ? this.transformChild(updatedChild) : undefined;
  }

  // Document operations
  async getDocument(id: string): Promise<Document | undefined> {
    const document = await DocumentModel.findById(id);
    return document ? this.transformDocument(document) : undefined;
  }

  async createDocument(document: InsertDocument): Promise<Document> {
    const newDocument = new DocumentModel(document);
    await newDocument.save();
    return this.transformDocument(newDocument);
  }

  async getUserDocuments(userId: string): Promise<Document[]> {
    const documents = await DocumentModel.find({ userId }).sort({ createdAt: -1 });
    return documents.map(d => this.transformDocument(d));
  }

  async updateDocument(id: string, document: Partial<Document>): Promise<Document | undefined> {
    const updatedDocument = await DocumentModel.findByIdAndUpdate(id, document, { new: true });
    return updatedDocument ? this.transformDocument(updatedDocument) : undefined;
  }

  async deleteDocument(id: string): Promise<void> {
    await DocumentModel.findByIdAndDelete(id);
  }

  // Scheme operations
  async getScheme(id: string): Promise<Scheme | undefined> {
    const scheme = await SchemeModel.findById(id);
    return scheme ? this.transformScheme(scheme) : undefined;
  }

  async createScheme(scheme: InsertScheme): Promise<Scheme> {
    const newScheme = new SchemeModel(scheme);
    await newScheme.save();
    return this.transformScheme(newScheme);
  }

  async getAllSchemes(): Promise<Scheme[]> {
    const schemes = await SchemeModel.find({ isActive: true }).sort({ createdAt: -1 });
    return schemes.map(s => this.transformScheme(s));
  }

  async searchSchemes(query: string): Promise<Scheme[]> {
    const schemes = await SchemeModel.find({
      isActive: true,
      $or: [
        { name: { $regex: query, $options: 'i' } },
        { description: { $regex: query, $options: 'i' } },
        { aiKeywords: { $in: [new RegExp(query, 'i')] } }
      ]
    }).sort({ createdAt: -1 });
    return schemes.map(s => this.transformScheme(s));
  }

  // Payment operations
  async getPayment(id: string): Promise<Payment | undefined> {
    const payment = await PaymentModel.findById(id);
    return payment ? this.transformPayment(payment) : undefined;
  }

  async createPayment(payment: InsertPayment): Promise<Payment> {
    const newPayment = new PaymentModel(payment);
    await newPayment.save();
    return this.transformPayment(newPayment);
  }

  async getUserPayments(userId: string): Promise<Payment[]> {
    const payments = await PaymentModel.find({ userId }).sort({ createdAt: -1 });
    return payments.map(p => this.transformPayment(p));
  }

  async updatePayment(id: string, payment: Partial<Payment>): Promise<Payment | undefined> {
    const updatedPayment = await PaymentModel.findByIdAndUpdate(id, payment, { new: true });
    return updatedPayment ? this.transformPayment(updatedPayment) : undefined;
  }

  // Transform methods to convert MongoDB documents to schema types
  private transformUser(user: any): User {
    return {
      id: user._id.toString(),
      username: user.username,
      email: user.email,
      password: user.password,
      aadhaarNumber: user.aadhaarNumber,
      phoneNumber: user.phoneNumber,
      name: user.name,
      address: user.address,
      isVerified: user.isVerified,
      otpVerified: user.otpVerified,
      biometricEnabled: user.biometricEnabled,
      pinEnabled: user.pinEnabled,
      pin: user.pin,
      createdAt: user.createdAt || new Date(),
      updatedAt: user.updatedAt || new Date()
    };
  }

  private transformOfficial(official: any): Official {
    return {
      id: official._id.toString(),
      employeeId: official.employeeId,
      name: official.name,
      email: official.email,
      department: official.department,
      designation: official.designation,
      phoneNumber: official.phoneNumber,
      isActive: official.isActive,
      createdAt: official.createdAt || new Date(),
      updatedAt: official.updatedAt || new Date()
    };
  }

  private transformComplaint(complaint: any): Complaint {
    return {
      id: complaint._id.toString(),
      userId: complaint.userId,
      title: complaint.title,
      description: complaint.description,
      category: complaint.category,
      priority: complaint.priority,
      status: complaint.status,
      location: complaint.location,
      attachments: complaint.attachments || [],
      assignedTo: complaint.assignedTo,
      resolution: complaint.resolution,
      voiceRecording: complaint.voiceRecording,
      createdAt: complaint.createdAt || new Date(),
      updatedAt: complaint.updatedAt || new Date()
    };
  }

  private transformChild(child: any): Child {
    return {
      id: child._id.toString(),
      parentId: child.parentId,
      name: child.name,
      dateOfBirth: child.dateOfBirth,
      gender: child.gender,
      aadhaarNumber: child.aadhaarNumber,
      schoolName: child.schoolName,
      schoolId: child.schoolId,
      class: child.class,
      vaccinations: child.vaccinations || [],
      attendance: child.attendance || [],
      healthRecords: child.healthRecords || [],
      createdAt: child.createdAt || new Date(),
      updatedAt: child.updatedAt || new Date()
    };
  }

  private transformDocument(document: any): Document {
    return {
      id: document._id.toString(),
      userId: document.userId,
      name: document.name,
      type: document.type,
      fileUrl: document.fileUrl,
      fileSize: document.fileSize,
      mimeType: document.mimeType,
      isVerified: document.isVerified,
      verifiedBy: document.verifiedBy,
      expiryDate: document.expiryDate,
      tags: document.tags || [],
      createdAt: document.createdAt || new Date(),
      updatedAt: document.updatedAt || new Date()
    };
  }

  private transformScheme(scheme: any): Scheme {
    return {
      id: scheme._id.toString(),
      name: scheme.name,
      description: scheme.description,
      eligibilityCriteria: scheme.eligibilityCriteria,
      benefitAmount: scheme.benefitAmount,
      benefitType: scheme.benefitType,
      category: scheme.category,
      targetStates: scheme.targetStates || [],
      ageGroup: scheme.ageGroup,
      incomeLimit: scheme.incomeLimit,
      applicationDeadline: scheme.applicationDeadline,
      documentsRequired: scheme.documentsRequired,
      applicationProcess: scheme.applicationProcess,
      officialWebsite: scheme.officialWebsite,
      contactInfo: scheme.contactInfo,
      isActive: scheme.isActive,
      aiKeywords: scheme.aiKeywords || [],
      createdAt: scheme.createdAt || new Date(),
      updatedAt: scheme.updatedAt || new Date()
    };
  }

  private transformPayment(payment: any): Payment {
    return {
      id: payment._id.toString(),
      userId: payment.userId,
      type: payment.type,
      amount: payment.amount,
      billNumber: payment.billNumber,
      dueDate: payment.dueDate,
      paymentDate: payment.paymentDate,
      status: payment.status,
      paymentMethod: payment.paymentMethod,
      transactionId: payment.transactionId,
      providerName: payment.providerName,
      providerCode: payment.providerCode,
      billDetails: payment.billDetails,
      reminderSent: payment.reminderSent,
      createdAt: payment.createdAt || new Date(),
      updatedAt: payment.updatedAt || new Date()
    };
  }
}

export const storage = new MongoDBStorage();
