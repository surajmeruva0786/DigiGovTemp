import { Request, Response } from 'express';
import { DocumentModel } from '../models/Document';
import { InsertDocument } from '@shared/schema';
import { AuthenticatedRequest } from '../middleware/auth';
import { uploadFile, deleteFile } from '../services/cloudinary';
import { createNotification } from '../services/notifications';

export const uploadDocument = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const file = (req as any).file as Express.Multer.File;
    if (!file) {
      res.status(400).json({ message: 'No file provided' });
      return;
    }

    const { name, type, tags } = req.body;

    // Upload to Cloudinary
    const uploadResult = await uploadFile(file.buffer, {
      folder: `documents/${req.user.userId}`,
      resource_type: 'auto'
    });

    const document = new DocumentModel({
      userId: req.user.userId,
      name: name || file.originalname,
      type,
      fileUrl: uploadResult.secure_url,
      fileSize: file.size,
      mimeType: file.mimetype,
      tags: tags ? tags.split(',').map((tag: string) => tag.trim()) : []
    });

    await document.save();

    res.status(201).json({
      message: 'Document uploaded successfully',
      document: {
        id: document._id,
        name: document.name,
        type: document.type,
        fileUrl: document.fileUrl,
        isVerified: document.isVerified
      }
    });
  } catch (error) {
    console.error('Upload document error:', error);
    res.status(500).json({ message: 'Failed to upload document' });
  }
};

export const getUserDocuments = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const type = req.query.type as string;
    const verified = req.query.verified as string;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    let query: any = { userId: req.user.userId };

    if (type) {
      query.type = type;
    }

    if (verified === 'true') {
      query.isVerified = true;
    } else if (verified === 'false') {
      query.isVerified = false;
    }

    const documents = await DocumentModel.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('verifiedBy', 'name department');

    const total = await DocumentModel.countDocuments(query);

    res.json({
      documents,
      pagination: {
        current: page,
        total: Math.ceil(total / limit),
        count: total
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch documents' });
  }
};

export const getDocumentById = async (req: AuthenticatedRequest<{ id: string }>, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const document = await DocumentModel.findOne({
      _id: req.params.id,
      userId: req.user.userId
    }).populate('verifiedBy', 'name department');

    if (!document) {
      res.status(404).json({ message: 'Document not found' });
      return;
    }

    res.json({ document });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch document' });
  }
};

export const updateDocument = async (req: AuthenticatedRequest<{ id: string }, {}, { name?: string; tags?: string[] }>, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const document = await DocumentModel.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      req.body,
      { new: true }
    );

    if (!document) {
      res.status(404).json({ message: 'Document not found' });
      return;
    }

    res.json({
      message: 'Document updated successfully',
      document
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update document' });
  }
};

export const deleteDocument = async (req: AuthenticatedRequest<{ id: string }>, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const document = await DocumentModel.findOne({
      _id: req.params.id,
      userId: req.user.userId
    });

    if (!document) {
      res.status(404).json({ message: 'Document not found' });
      return;
    }

    // Delete from Cloudinary
    try {
      const publicId = document.fileUrl.split('/').slice(-2).join('/').split('.')[0];
      await deleteFile(publicId);
    } catch (cloudinaryError) {
      console.error('Error deleting from Cloudinary:', cloudinaryError);
    }

    // Delete from database
    await DocumentModel.findByIdAndDelete(req.params.id);

    res.json({ message: 'Document deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete document' });
  }
};

export const verifyDocument = async (req: AuthenticatedRequest<{ id: string }, {}, { officialId: string }>, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const { officialId } = req.body;

    const document = await DocumentModel.findByIdAndUpdate(
      req.params.id,
      { 
        isVerified: true,
        verifiedBy: officialId
      },
      { new: true }
    );

    if (!document) {
      res.status(404).json({ message: 'Document not found' });
      return;
    }

    // Send notification to user
    createNotification({
      userId: document.userId,
      type: 'document_verified',
      title: 'Document Verified',
      message: `Your ${document.type} document "${document.name}" has been verified`,
      priority: 'medium',
      actionUrl: `/documents/${document._id}`
    });

    res.json({
      message: 'Document verified successfully',
      document
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to verify document' });
  }
};

export const getDocumentTypes = async (req: Request, res: Response): Promise<void> => {
  try {
    const types = [
      { value: 'aadhaar', label: 'Aadhaar Card', required: true },
      { value: 'pan', label: 'PAN Card', required: false },
      { value: 'passport', label: 'Passport', required: false },
      { value: 'driving_license', label: 'Driving License', required: false },
      { value: 'birth_certificate', label: 'Birth Certificate', required: false },
      { value: 'income_certificate', label: 'Income Certificate', required: false },
      { value: 'caste_certificate', label: 'Caste Certificate', required: false },
      { value: 'domicile', label: 'Domicile Certificate', required: false },
      { value: 'other', label: 'Other', required: false }
    ];

    res.json({ types });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch document types' });
  }
};

export const getDocumentStats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const totalDocuments = await DocumentModel.countDocuments({ userId: req.user.userId });
    const verifiedDocuments = await DocumentModel.countDocuments({ userId: req.user.userId, isVerified: true });
    const pendingDocuments = totalDocuments - verifiedDocuments;

    const documentsByType = await DocumentModel.aggregate([
      { $match: { userId: req.user.userId } },
      { $group: { _id: '$type', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    res.json({
      stats: {
        total: totalDocuments,
        verified: verifiedDocuments,
        pending: pendingDocuments,
        verificationPercentage: totalDocuments > 0 ? Math.round((verifiedDocuments / totalDocuments) * 100) : 0
      },
      byType: documentsByType
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch document statistics' });
  }
};
