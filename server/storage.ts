import { getDB } from './config/database';
import { eq, and, or, like, ilike } from 'drizzle-orm';
import { 
  users, 
  officials, 
  complaints, 
  children, 
  documents, 
  schemes, 
  payments,
  User, 
  InsertUser, 
  Official, 
  InsertOfficial, 
  Complaint, 
  InsertComplaint, 
  Child, 
  InsertChild, 
  Document, 
  InsertDocument, 
  Scheme, 
  InsertScheme, 
  Payment, 
  InsertPayment 
} from '@shared/schema';

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByPhone(phone: string): Promise<User | undefined>;
  checkUserExists(username: string, email: string, aadhaarNumber: string, phoneNumber: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: Partial<User>): Promise<User | undefined>;
  
  // Official operations
  getOfficial(id: string): Promise<Official | undefined>;
  createOfficial(official: InsertOfficial): Promise<Official>;
  findActiveOfficialByCategory(category: string): Promise<Official | undefined>;
  
  // Complaint operations
  getComplaint(id: string): Promise<Complaint | undefined>;
  getComplaintWithOfficial(id: string): Promise<any>;
  createComplaint(complaint: InsertComplaint): Promise<Complaint>;
  getUserComplaints(userId: string): Promise<Complaint[]>;
  getUserComplaintsWithOfficials(userId: string): Promise<any[]>;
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

export class DrizzleStorage implements IStorage {
  private get db() {
    return getDB();
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const result = await this.db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await this.db.select().from(users).where(
      or(
        eq(users.username, username),
        eq(users.email, username),
        eq(users.phoneNumber, username)
      )
    ).limit(1);
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await this.db.select().from(users).where(eq(users.email, email)).limit(1);
    return result[0];
  }

  async getUserByPhone(phone: string): Promise<User | undefined> {
    const result = await this.db.select().from(users).where(eq(users.phoneNumber, phone)).limit(1);
    return result[0];
  }

  async checkUserExists(username: string, email: string, aadhaarNumber: string, phoneNumber: string): Promise<User | undefined> {
    const result = await this.db.select().from(users).where(
      or(
        eq(users.username, username),
        eq(users.email, email),
        eq(users.aadhaarNumber, aadhaarNumber),
        eq(users.phoneNumber, phoneNumber)
      )
    ).limit(1);
    return result[0];
  }

  async createUser(user: InsertUser): Promise<User> {
    const result = await this.db.insert(users).values(user).returning();
    return result[0];
  }

  async updateUser(id: string, userData: Partial<User>): Promise<User | undefined> {
    const result = await this.db.update(users)
      .set({ ...userData, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return result[0];
  }

  // Official operations
  async getOfficial(id: string): Promise<Official | undefined> {
    const result = await this.db.select().from(officials).where(eq(officials.id, id)).limit(1);
    return result[0];
  }

  async createOfficial(official: InsertOfficial): Promise<Official> {
    const result = await this.db.insert(officials).values(official).returning();
    return result[0];
  }

  async findActiveOfficialByCategory(category: string): Promise<Official | undefined> {
    const result = await this.db.select().from(officials).where(
      and(
        eq(officials.isActive, true),
        ilike(officials.department, `%${category}%`)
      )
    ).limit(1);
    return result[0];
  }

  // Complaint operations
  async getComplaint(id: string): Promise<Complaint | undefined> {
    const result = await this.db.select().from(complaints).where(eq(complaints.id, id)).limit(1);
    return result[0];
  }

  async createComplaint(complaint: InsertComplaint): Promise<Complaint> {
    const result = await this.db.insert(complaints).values(complaint).returning();
    return result[0];
  }

  async getUserComplaints(userId: string): Promise<Complaint[]> {
    return await this.db.select().from(complaints).where(eq(complaints.userId, userId));
  }

  async getComplaintWithOfficial(id: string): Promise<any> {
    const complaint = await this.getComplaint(id);
    if (!complaint) return undefined;
    
    if (complaint.assignedTo) {
      const official = await this.getOfficial(complaint.assignedTo);
      return { 
        ...complaint, 
        assignedTo: official ? {
          _id: official.id,
          name: official.name,
          department: official.department,
          designation: official.designation || 'Officer'
        } : complaint.assignedTo
      };
    }
    
    return complaint;
  }

  async getUserComplaintsWithOfficials(userId: string): Promise<any[]> {
    const complaints = await this.getUserComplaints(userId);
    
    // Get all unique official IDs
    const officialIds = [...new Set(complaints.map(c => c.assignedTo).filter(Boolean))];
    
    // Fetch all officials in one batch
    const officials = await Promise.all(
      officialIds.map(id => this.getOfficial(id!))
    );
    
    // Create a map for quick lookup
    const officialMap = new Map();
    officials.forEach((official, index) => {
      if (official) officialMap.set(officialIds[index], official);
    });
    
    // Enhance complaints with official data - populate assignedTo with official info
    return complaints.map(complaint => {
      if (complaint.assignedTo) {
        const official = officialMap.get(complaint.assignedTo);
        return {
          ...complaint,
          assignedTo: official ? {
            _id: official.id,
            name: official.name,
            department: official.department,
            designation: official.designation || 'Officer'
          } : complaint.assignedTo
        };
      }
      return complaint;
    });
  }

  async updateComplaint(id: string, complaintData: Partial<Complaint>): Promise<Complaint | undefined> {
    const result = await this.db.update(complaints)
      .set({ ...complaintData, updatedAt: new Date() })
      .where(eq(complaints.id, id))
      .returning();
    return result[0];
  }

  // Child operations
  async getChild(id: string): Promise<Child | undefined> {
    const result = await this.db.select().from(children).where(eq(children.id, id)).limit(1);
    return result[0];
  }

  async createChild(child: InsertChild): Promise<Child> {
    const result = await this.db.insert(children).values(child).returning();
    return result[0];
  }

  async getUserChildren(userId: string): Promise<Child[]> {
    return await this.db.select().from(children).where(eq(children.parentId, userId));
  }

  async updateChild(id: string, childData: Partial<Child>): Promise<Child | undefined> {
    const result = await this.db.update(children)
      .set({ ...childData, updatedAt: new Date() })
      .where(eq(children.id, id))
      .returning();
    return result[0];
  }

  // Document operations
  async getDocument(id: string): Promise<Document | undefined> {
    const result = await this.db.select().from(documents).where(eq(documents.id, id)).limit(1);
    return result[0];
  }

  async createDocument(document: InsertDocument): Promise<Document> {
    const result = await this.db.insert(documents).values(document).returning();
    return result[0];
  }

  async getUserDocuments(userId: string): Promise<Document[]> {
    return await this.db.select().from(documents).where(eq(documents.userId, userId));
  }

  async updateDocument(id: string, documentData: Partial<Document>): Promise<Document | undefined> {
    const result = await this.db.update(documents)
      .set({ ...documentData, updatedAt: new Date() })
      .where(eq(documents.id, id))
      .returning();
    return result[0];
  }

  async deleteDocument(id: string): Promise<void> {
    await this.db.delete(documents).where(eq(documents.id, id));
  }

  // Scheme operations
  async getScheme(id: string): Promise<Scheme | undefined> {
    const result = await this.db.select().from(schemes).where(eq(schemes.id, id)).limit(1);
    return result[0];
  }

  async createScheme(scheme: InsertScheme): Promise<Scheme> {
    const result = await this.db.insert(schemes).values(scheme).returning();
    return result[0];
  }

  async getAllSchemes(): Promise<Scheme[]> {
    return await this.db.select().from(schemes).where(eq(schemes.isActive, true));
  }

  async searchSchemes(query: string): Promise<Scheme[]> {
    return await this.db.select().from(schemes).where(
      and(
        eq(schemes.isActive, true),
        or(
          like(schemes.name, `%${query}%`),
          like(schemes.description, `%${query}%`)
        )
      )
    );
  }

  // Payment operations
  async getPayment(id: string): Promise<Payment | undefined> {
    const result = await this.db.select().from(payments).where(eq(payments.id, id)).limit(1);
    return result[0];
  }

  async createPayment(payment: InsertPayment): Promise<Payment> {
    const result = await this.db.insert(payments).values(payment).returning();
    return result[0];
  }

  async getUserPayments(userId: string): Promise<Payment[]> {
    return await this.db.select().from(payments).where(eq(payments.userId, userId));
  }

  async updatePayment(id: string, paymentData: Partial<Payment>): Promise<Payment | undefined> {
    const result = await this.db.update(payments)
      .set({ ...paymentData, updatedAt: new Date() })
      .where(eq(payments.id, id))
      .returning();
    return result[0];
  }
}

// Export a singleton instance
export const storage = new DrizzleStorage();