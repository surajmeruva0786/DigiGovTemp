import type { Express } from "express";
import { createServer, type Server } from "http";
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { authenticate, optionalAuth } from './middleware/auth';
import { validateBody, validateQuery } from './middleware/validation';
import { uploadSingle, uploadMultiple } from './middleware/upload';

// Import controllers
import * as authController from './controllers/auth';
import * as complaintsController from './controllers/complaints';
import * as childrenController from './controllers/children';
import * as schemesController from './controllers/schemes';
import * as documentsController from './controllers/documents';
import * as paymentsController from './controllers/payments';
import { getUserNotifications, markNotificationAsRead } from './services/notifications';
import { parseVoiceCommand, generateVoiceResponse } from './services/voice';

// Import schemas for validation
import { 
  registerSchema, 
  loginSchema, 
  verifyOtpSchema,
  insertComplaintSchema,
  insertChildSchema,
  insertDocumentSchema,
  insertSchemeSchema,
  insertPaymentSchema
} from '@shared/schema';

export async function registerRoutes(app: Express): Promise<Server> {
  // Security middleware
  app.use(helmet());
  app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5000',
    credentials: true
  }));

  // Rate limiting
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100 // limit each IP to 100 requests per windowMs
  });
  app.use('/api', limiter);

  // Auth routes
  app.post('/api/auth/register', validateBody(registerSchema), authController.register);
  app.post('/api/auth/login', validateBody(loginSchema), authController.login);
  app.post('/api/auth/verify-otp', validateBody(verifyOtpSchema), authController.verifyRegistrationOTP);
  app.post('/api/auth/resend-otp', authController.resendOTP);
  app.post('/api/auth/setup-pin', authenticate, authController.setupPIN);
  app.get('/api/auth/me', authenticate, authController.getCurrentUser);

  // Complaints routes
  app.post('/api/complaints', authenticate, uploadMultiple('attachments'), validateBody(insertComplaintSchema.omit({ userId: true })), complaintsController.createComplaint);
  app.get('/api/complaints', authenticate, complaintsController.getUserComplaints);
  app.get('/api/complaints/:id', authenticate, complaintsController.getComplaintById);
  app.patch('/api/complaints/:id/status', authenticate, complaintsController.updateComplaintStatus);
  app.post('/api/complaints/:id/voice', authenticate, uploadSingle('voice'), complaintsController.uploadComplaintVoice);

  // Children routes
  app.post('/api/children', authenticate, validateBody(insertChildSchema.omit({ parentId: true })), childrenController.addChild);
  app.get('/api/children', authenticate, childrenController.getUserChildren);
  app.get('/api/children/summary', authenticate, childrenController.getChildrenSummary);
  app.get('/api/children/:id', authenticate, childrenController.getChildById);
  app.patch('/api/children/:id', authenticate, childrenController.updateChild);
  app.post('/api/children/:id/vaccinations', authenticate, childrenController.addVaccination);
  app.post('/api/children/:id/attendance', authenticate, childrenController.addAttendance);
  app.post('/api/children/:id/health-records', authenticate, childrenController.addHealthRecord);
  app.post('/api/children/check-reminders', authenticate, childrenController.checkReminders);

  // Schemes routes
  app.get('/api/schemes', optionalAuth, schemesController.getAllSchemes);
  app.get('/api/schemes/search', optionalAuth, schemesController.searchSchemes);
  app.get('/api/schemes/categories', schemesController.getSchemeCategories);
  app.get('/api/schemes/eligible', authenticate, schemesController.getEligibleSchemes);
  app.get('/api/schemes/:id', schemesController.getSchemeById);
  app.post('/api/schemes', validateBody(insertSchemeSchema), schemesController.createScheme); // Admin only in production

  // Documents routes
  app.post('/api/documents', authenticate, uploadSingle('file'), documentsController.uploadDocument);
  app.get('/api/documents', authenticate, documentsController.getUserDocuments);
  app.get('/api/documents/types', documentsController.getDocumentTypes);
  app.get('/api/documents/stats', authenticate, documentsController.getDocumentStats);
  app.get('/api/documents/:id', authenticate, documentsController.getDocumentById);
  app.patch('/api/documents/:id', authenticate, documentsController.updateDocument);
  app.delete('/api/documents/:id', authenticate, documentsController.deleteDocument);
  app.post('/api/documents/:id/verify', authenticate, documentsController.verifyDocument); // Official only in production

  // Payments routes
  app.post('/api/payments/bills', authenticate, validateBody(insertPaymentSchema.omit({ userId: true })), paymentsController.addBill);
  app.get('/api/payments/bills', authenticate, paymentsController.getUserBills);
  app.get('/api/payments/bills/due', authenticate, paymentsController.getDueBills);
  app.get('/api/payments/bills/stats', authenticate, paymentsController.getBillStats);
  app.get('/api/payments/bills/:id', authenticate, paymentsController.getBillById);
  app.post('/api/payments/bills/:id/initiate', authenticate, paymentsController.initiatePayment);
  app.post('/api/payments/bills/:id/verify', authenticate, paymentsController.verifyPayment);
  app.get('/api/payments/history', authenticate, paymentsController.getPaymentHistory);
  app.post('/api/payments/check-reminders', authenticate, paymentsController.checkBillReminders);

  // Notifications routes
  app.get('/api/notifications', authenticate, async (req, res) => {
    try {
      if (!req.user) {
        res.status(401).json({ message: 'User not authenticated' });
        return;
      }
      
      const notifications = getUserNotifications(req.user.userId);
      res.json({ notifications });
    } catch (error) {
      res.status(500).json({ message: 'Failed to fetch notifications' });
    }
  });

  app.patch('/api/notifications/:id/read', authenticate, async (req, res) => {
    try {
      if (!req.user) {
        res.status(401).json({ message: 'User not authenticated' });
        return;
      }
      
      const success = markNotificationAsRead(req.user.userId, req.params.id);
      if (success) {
        res.json({ message: 'Notification marked as read' });
      } else {
        res.status(404).json({ message: 'Notification not found' });
      }
    } catch (error) {
      res.status(500).json({ message: 'Failed to mark notification as read' });
    }
  });

  // Voice assistant routes
  app.post('/api/voice/command', authenticate, async (req, res) => {
    try {
      const { transcript } = req.body;
      if (!transcript) {
        res.status(400).json({ message: 'Transcript is required' });
        return;
      }

      const command = parseVoiceCommand(transcript);
      const response = generateVoiceResponse(command);
      
      res.json({ command, response });
    } catch (error) {
      res.status(500).json({ message: 'Failed to process voice command' });
    }
  });

  // Health check route
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  const httpServer = createServer(app);
  return httpServer;
}
