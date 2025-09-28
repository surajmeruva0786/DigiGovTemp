import { Request, Response } from 'express';
// TODO: Replace with Drizzle storage interface
import { InsertPayment } from '@shared/schema';
import { AuthenticatedRequest } from '../middleware/auth';
import { createOTP, verifyOTP } from '../services/otp';
import { sendBillDueReminder } from '../services/notifications';
import { comparePin } from '../services/auth';
// TODO: Replace with Drizzle storage interface

export const addBill = async (req: AuthenticatedRequest<{}, {}, InsertPayment>, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const billData = {
      ...req.body,
      userId: req.user.userId
    };

    const bill = new PaymentModel(billData);
    await bill.save();

    res.status(201).json({
      message: 'Bill added successfully',
      bill: {
        id: bill._id,
        type: bill.type,
        amount: bill.amount,
        dueDate: bill.dueDate,
        status: bill.status
      }
    });
  } catch (error) {
    console.error('Add bill error:', error);
    res.status(500).json({ message: 'Failed to add bill' });
  }
};

export const getUserBills = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const status = req.query.status as string;
    const type = req.query.type as string;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    let query: any = { userId: req.user.userId };

    if (status) {
      query.status = status;
    }

    if (type) {
      query.type = type;
    }

    const bills = await PaymentModel.find(query)
      .sort({ dueDate: 1, createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await PaymentModel.countDocuments(query);

    res.json({
      bills,
      pagination: {
        current: page,
        total: Math.ceil(total / limit),
        count: total
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch bills' });
  }
};

export const getBillById = async (req: AuthenticatedRequest<{ id: string }>, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const bill = await PaymentModel.findOne({
      _id: req.params.id,
      userId: req.user.userId
    });

    if (!bill) {
      res.status(404).json({ message: 'Bill not found' });
      return;
    }

    res.json({ bill });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch bill' });
  }
};

export const initiatePayment = async (req: AuthenticatedRequest<{ id: string }, {}, { paymentMethod: string; pin?: string }>, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const { paymentMethod, pin } = req.body;

    const bill = await PaymentModel.findOne({
      _id: req.params.id,
      userId: req.user.userId,
      status: 'pending'
    });

    if (!bill) {
      res.status(404).json({ message: 'Bill not found or already paid' });
      return;
    }

    // Verify PIN if provided
    if (pin) {
      const user = await UserModel.findById(req.user.userId);
      if (!user?.pin || !user.pinEnabled) {
        res.status(400).json({ message: 'PIN not set up' });
        return;
      }

      const isPinValid = await comparePin(pin, user.pin);
      if (!isPinValid) {
        res.status(400).json({ message: 'Invalid PIN' });
        return;
      }
    }

    // Generate OTP for payment verification
    const otp = await createOTP(req.user.userId, 'payment');

    // Update bill with payment method
    bill.paymentMethod = paymentMethod as any;
    await bill.save();

    res.json({
      message: 'Payment initiated. Please verify OTP to complete payment.',
      billId: bill._id,
      amount: bill.amount,
      paymentMethod,
      otpSent: true
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to initiate payment' });
  }
};

export const verifyPayment = async (req: AuthenticatedRequest<{ id: string }, {}, { otp: string }>, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const { otp } = req.body;

    const bill = await PaymentModel.findOne({
      _id: req.params.id,
      userId: req.user.userId,
      status: 'pending'
    });

    if (!bill) {
      res.status(404).json({ message: 'Bill not found or already paid' });
      return;
    }

    // Verify OTP
    try {
      await verifyOTP({
        userId: req.user.userId,
        otp,
        type: 'payment'
      });
    } catch (otpError) {
      res.status(400).json({ message: (otpError as Error).message });
      return;
    }

    // Process payment (in real implementation, integrate with payment gateway)
    const transactionId = generateTransactionId();
    
    bill.status = 'paid';
    bill.paymentDate = new Date();
    bill.transactionId = transactionId;
    await bill.save();

    res.json({
      message: 'Payment completed successfully',
      bill: {
        id: bill._id,
        amount: bill.amount,
        transactionId: bill.transactionId,
        paymentDate: bill.paymentDate,
        status: bill.status
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to verify payment' });
  }
};

export const getPaymentHistory = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    const payments = await PaymentModel.find({
      userId: req.user.userId,
      status: 'paid'
    })
      .sort({ paymentDate: -1 })
      .skip(skip)
      .limit(limit);

    const total = await PaymentModel.countDocuments({
      userId: req.user.userId,
      status: 'paid'
    });

    res.json({
      payments,
      pagination: {
        current: page,
        total: Math.ceil(total / limit),
        count: total
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch payment history' });
  }
};

export const getDueBills = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const today = new Date();
    const nextWeek = new Date();
    nextWeek.setDate(today.getDate() + 7);

    const dueBills = await PaymentModel.find({
      userId: req.user.userId,
      status: 'pending',
      dueDate: { $gte: today, $lte: nextWeek }
    }).sort({ dueDate: 1 });

    const overdueBills = await PaymentModel.find({
      userId: req.user.userId,
      status: 'pending',
      dueDate: { $lt: today }
    }).sort({ dueDate: 1 });

    res.json({
      dueBills,
      overdueBills,
      totalDueAmount: dueBills.reduce((sum, bill) => sum + bill.amount, 0),
      totalOverdueAmount: overdueBills.reduce((sum, bill) => sum + bill.amount, 0)
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch due bills' });
  }
};

export const getBillStats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const totalBills = await PaymentModel.countDocuments({ userId: req.user.userId });
    const paidBills = await PaymentModel.countDocuments({ userId: req.user.userId, status: 'paid' });
    const pendingBills = await PaymentModel.countDocuments({ userId: req.user.userId, status: 'pending' });

    const totalAmount = await PaymentModel.aggregate([
      { $match: { userId: req.user.userId, status: 'paid' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    const billsByType = await PaymentModel.aggregate([
      { $match: { userId: req.user.userId } },
      { $group: { _id: '$type', count: { $sum: 1 }, total: { $sum: '$amount' } } },
      { $sort: { count: -1 } }
    ]);

    res.json({
      stats: {
        total: totalBills,
        paid: paidBills,
        pending: pendingBills,
        totalAmountPaid: totalAmount.length > 0 ? totalAmount[0].total : 0
      },
      byType: billsByType
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch bill statistics' });
  }
};

export const checkBillReminders = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const today = new Date();
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(today.getDate() + 3);

    const upcomingBills = await PaymentModel.find({
      userId: req.user.userId,
      status: 'pending',
      dueDate: { $gte: today, $lte: threeDaysFromNow },
      reminderSent: false
    });

    upcomingBills.forEach(bill => {
      sendBillDueReminder(req.user!.userId, bill.type, bill.amount, bill.dueDate);
      bill.reminderSent = true;
      bill.save();
    });

    res.json({ 
      message: 'Bill reminders checked',
      remindersSent: upcomingBills.length
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to check bill reminders' });
  }
};

// Helper function
function generateTransactionId(): string {
  const timestamp = Date.now().toString();
  const random = Math.random().toString(36).substring(2, 15);
  return `TXN${timestamp}${random}`.toUpperCase();
}
