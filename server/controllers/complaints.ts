import { Request, Response } from 'express';
import { ComplaintModel } from '../models/Complaint';
import { OfficialModel } from '../models/Official';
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

    const complaint = new ComplaintModel(complaintData);
    await complaint.save();

    // Auto-assign to an available official based on category
    const availableOfficial = await OfficialModel.findOne({
      isActive: true,
      department: { $regex: complaintData.category, $options: 'i' }
    });

    if (availableOfficial) {
      complaint.assignedTo = availableOfficial._id.toString();
      complaint.status = 'in_progress';
      await complaint.save();
    }

    res.status(201).json({
      message: 'Complaint filed successfully',
      complaint: {
        id: complaint._id,
        title: complaint.title,
        status: complaint.status,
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

    const complaints = await ComplaintModel.find({ userId: req.user.userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('assignedTo', 'name department');

    const total = await ComplaintModel.countDocuments({ userId: req.user.userId });

    res.json({
      complaints,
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

    const complaint = await ComplaintModel.findOne({
      _id: req.params.id,
      userId: req.user.userId
    }).populate('assignedTo', 'name department designation');

    if (!complaint) {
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
    
    const complaint = await ComplaintModel.findByIdAndUpdate(
      req.params.id,
      { 
        status,
        ...(resolution && { resolution }),
        updatedAt: new Date()
      },
      { new: true }
    );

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
      actionUrl: `/complaints/${complaint._id}`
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

    const complaint = await ComplaintModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { voiceRecording: uploadResult.secure_url },
      { new: true }
    );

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
