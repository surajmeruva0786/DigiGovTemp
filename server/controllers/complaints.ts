import { Request, Response } from 'express';
import { storage } from '../storage';
import { InsertComplaint } from '@shared/schema';
import { AuthenticatedRequest } from '../middleware/auth';
import { uploadFile } from '../services/cloudinary';
import { createNotification } from '../services/notifications';

export const createComplaint = async (req: AuthenticatedRequest<{}, {}, InsertComplaint>, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const complaintData = {
      ...req.body,
      userId: req.user.userId
    };

    // Handle file uploads if present
    const files = (req as any).files as Express.Multer.File[];
    if (files && files.length > 0) {
      const uploadPromises = files.map(file => 
        uploadFile(file.buffer, {
          folder: 'complaints',
          resource_type: 'auto'
        })
      );
      
      const uploadResults = await Promise.all(uploadPromises);
      complaintData.attachments = uploadResults.map(result => result.secure_url);
    }

    const complaint = await storage.createComplaint(complaintData);

    // Auto-assign to an available official based on category
    const availableOfficial = await storage.findActiveOfficialByCategory(complaintData.category);
    
    if (availableOfficial) {
      await storage.updateComplaint(complaint.id, {
        assignedTo: availableOfficial.id,
        status: 'in_progress'
      });
    }
    
    res.status(201).json({
      message: 'Complaint filed successfully',
      complaint: {
        id: complaint.id,
        title: complaint.title,
        status: availableOfficial ? 'in_progress' : complaint.status,
        category: complaint.category
      }
    });
  } catch (error) {
    console.error('Create complaint error:', error);
    res.status(500).json({ message: 'Failed to create complaint' });
  }
};

export const getUserComplaints = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    const complaints = await storage.getUserComplaintsWithOfficials(req.user.userId);
    
    // Apply pagination in memory for now (TODO: Add pagination to storage interface)
    const total = complaints.length;
    const paginatedComplaints = complaints
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(skip, skip + limit);

    res.json({
      complaints: paginatedComplaints,
      pagination: {
        current: page,
        total: Math.ceil(total / limit),
        count: total
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch complaints' });
  }
};

export const getComplaintById = async (req: AuthenticatedRequest<{ id: string }>, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const complaint = await storage.getComplaintWithOfficial(req.params.id);

    if (!complaint || complaint.userId !== req.user.userId) {
      res.status(404).json({ message: 'Complaint not found' });
      return;
    }

    res.json({ complaint });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch complaint' });
  }
};

export const updateComplaintStatus = async (req: AuthenticatedRequest<{ id: string }, {}, { status: string; resolution?: string }>, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const { status, resolution } = req.body;
    
    const complaint = await storage.updateComplaint(req.params.id, { 
      status,
      ...(resolution && { resolution })
    });

    if (!complaint) {
      res.status(404).json({ message: 'Complaint not found' });
      return;
    }

    // Send notification to user about status update
    createNotification({
      userId: complaint.userId,
      type: 'complaint_update',
      title: 'Complaint Status Updated',
      message: `Your complaint "${complaint.title}" has been ${status}`,
      priority: 'medium',
      actionUrl: `/complaints/${complaint.id}`
    });

    res.json({
      message: 'Complaint status updated successfully',
      complaint
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update complaint status' });
  }
};

export const uploadComplaintVoice = async (req: AuthenticatedRequest<{ id: string }>, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const file = (req as any).file as Express.Multer.File;
    if (!file) {
      res.status(400).json({ message: 'No audio file provided' });
      return;
    }

    const uploadResult = await uploadFile(file.buffer, {
      folder: 'complaints/voice',
      resource_type: 'video' // Cloudinary uses 'video' for audio files
    });

    // First verify the complaint belongs to the user
    const existingComplaint = await storage.getComplaint(req.params.id);
    if (!existingComplaint || existingComplaint.userId !== req.user.userId) {
      res.status(404).json({ message: 'Complaint not found' });
      return;
    }
    
    const complaint = await storage.updateComplaint(req.params.id, { 
      voiceRecording: uploadResult.secure_url 
    });

    if (!complaint) {
      res.status(404).json({ message: 'Complaint not found' });
      return;
    }

    res.json({
      message: 'Voice recording uploaded successfully',
      voiceUrl: uploadResult.secure_url
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to upload voice recording' });
  }
};
