import { Request, Response } from 'express';
import { storage } from '../storage';
import { InsertChild } from '@shared/schema';
import { AuthenticatedRequest } from '../middleware/auth';
import { createNotification, checkVaccinationReminders, checkAttendanceReminders } from '../services/notifications';

export const addChild = async (req: AuthenticatedRequest<{}, {}, InsertChild>, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const childData = {
      ...req.body,
      parentId: req.user.userId
    };

    const child = await storage.createChild(childData);

    res.status(201).json({
      message: 'Child added successfully',
      child: {
        id: child.id,
        name: child.name,
        dateOfBirth: child.dateOfBirth
      }
    });
  } catch (error) {
    console.error('Add child error:', error);
    res.status(500).json({ message: 'Failed to add child' });
  }
};

export const getUserChildren = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const children = await storage.getUserChildren(req.user.userId);

    res.json({ children });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch children' });
  }
};

export const getChildById = async (req: AuthenticatedRequest<{ id: string }>, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const child = await storage.getChild(req.params.id);
    
    if (!child || child.parentId !== req.user.userId) {
      res.status(404).json({ message: 'Child not found' });
      return;
    }

    res.json({ child });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch child' });
  }
};

export const updateChild = async (req: AuthenticatedRequest<{ id: string }, {}, Partial<InsertChild>>, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    // First verify the child belongs to the user
    const existingChild = await storage.getChild(req.params.id);
    if (!existingChild || existingChild.parentId !== req.user.userId) {
      res.status(404).json({ message: 'Child not found' });
      return;
    }
    
    const child = await storage.updateChild(req.params.id, req.body);

    if (!child) {
      res.status(404).json({ message: 'Child not found' });
      return;
    }

    res.json({
      message: 'Child updated successfully',
      child
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update child' });
  }
};

export const addVaccination = async (req: AuthenticatedRequest<{ id: string }, {}, { name: string; date: string; dueDate?: string; completed: boolean }>, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const { name, date, dueDate, completed } = req.body;

    const vaccination = {
      name,
      date: new Date(date),
      dueDate: dueDate ? new Date(dueDate) : undefined,
      completed
    };

    // First verify the child belongs to the user
    const existingChild = await storage.getChild(req.params.id);
    if (!existingChild || existingChild.parentId !== req.user.userId) {
      res.status(404).json({ message: 'Child not found' });
      return;
    }
    
    // Add vaccination to the array
    const updatedVaccinations = [...(existingChild.vaccinations || []), vaccination];
    const child = await storage.updateChild(req.params.id, { 
      vaccinations: updatedVaccinations 
    });

    if (!child) {
      res.status(404).json({ message: 'Child not found' });
      return;
    }

    res.json({
      message: 'Vaccination record added successfully',
      child
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to add vaccination record' });
  }
};

export const addAttendance = async (req: AuthenticatedRequest<{ id: string }, {}, { date: string; present: boolean; reason?: string }>, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const { date, present, reason } = req.body;

    const attendance = {
      date: new Date(date),
      present,
      reason
    };

    // First verify the child belongs to the user
    const existingChild = await storage.getChild(req.params.id);
    if (!existingChild || existingChild.parentId !== req.user.userId) {
      res.status(404).json({ message: 'Child not found' });
      return;
    }
    
    // Add attendance record to the array  
    const updatedAttendance = [...(existingChild.attendance || []), attendance];
    const child = await storage.updateChild(req.params.id, { 
      attendance: updatedAttendance 
    });

    if (!child) {
      res.status(404).json({ message: 'Child not found' });
      return;
    }

    res.json({
      message: 'Attendance record added successfully',
      child
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to add attendance record' });
  }
};

export const addHealthRecord = async (req: AuthenticatedRequest<{ id: string }, {}, { checkupDate: string; height?: number; weight?: number; notes?: string; doctorName?: string }>, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const { checkupDate, height, weight, notes, doctorName } = req.body;

    const healthRecord = {
      checkupDate: new Date(checkupDate),
      height,
      weight,
      notes,
      doctorName
    };

    // First verify the child belongs to the user
    const existingChild = await storage.getChild(req.params.id);
    if (!existingChild || existingChild.parentId !== req.user.userId) {
      res.status(404).json({ message: 'Child not found' });
      return;
    }
    
    // Add health record to the array
    const updatedHealthRecords = [...(existingChild.healthRecords || []), healthRecord];
    const child = await storage.updateChild(req.params.id, { 
      healthRecords: updatedHealthRecords 
    });

    if (!child) {
      res.status(404).json({ message: 'Child not found' });
      return;
    }

    res.json({
      message: 'Health record added successfully',
      child
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to add health record' });
  }
};

export const getChildrenSummary = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const children = await storage.getUserChildren(req.user.userId);

    const summary = children.map(child => {
      const totalAttendance = child.attendance.length;
      const presentDays = child.attendance.filter(att => att.present).length;
      const attendancePercentage = totalAttendance > 0 ? (presentDays / totalAttendance) * 100 : 0;

      const upcomingVaccinations = child.vaccinations.filter(vac => 
        !vac.completed && vac.dueDate && new Date(vac.dueDate) >= new Date()
      );

      return {
        id: child.id,
        name: child.name,
        dateOfBirth: child.dateOfBirth,
        schoolName: child.schoolName,
        attendancePercentage: Math.round(attendancePercentage),
        upcomingVaccinations: upcomingVaccinations.length,
        nextVaccination: upcomingVaccinations.length > 0 ? upcomingVaccinations[0] : null
      };
    });

    res.json({ summary });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch children summary' });
  }
};

// Check and send reminders
export const checkReminders = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const children = await storage.getUserChildren(req.user.userId);
    
    checkVaccinationReminders(children);
    checkAttendanceReminders(children);

    res.json({ message: 'Reminders checked successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to check reminders' });
  }
};
