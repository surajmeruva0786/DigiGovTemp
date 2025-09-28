import { Child } from '@shared/schema';

export interface Notification {
  id: string;
  userId: string;
  type: 'vaccination' | 'attendance' | 'bill_due' | 'complaint_update' | 'scheme_eligible' | 'document_verified';
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high';
  read: boolean;
  actionUrl?: string;
  createdAt: Date;
}

interface NotificationStore {
  [userId: string]: Notification[];
}

const notificationStore: NotificationStore = {};

export const createNotification = (notification: Omit<Notification, 'id' | 'createdAt' | 'read'>): Notification => {
  const newNotification: Notification = {
    ...notification,
    id: Math.random().toString(36).substring(2, 15),
    read: false,
    createdAt: new Date()
  };
  
  if (!notificationStore[notification.userId]) {
    notificationStore[notification.userId] = [];
  }
  
  notificationStore[notification.userId].unshift(newNotification);
  
  // Keep only latest 50 notifications per user
  if (notificationStore[notification.userId].length > 50) {
    notificationStore[notification.userId] = notificationStore[notification.userId].slice(0, 50);
  }
  
  return newNotification;
};

export const getUserNotifications = (userId: string): Notification[] => {
  return notificationStore[userId] || [];
};

export const markNotificationAsRead = (userId: string, notificationId: string): boolean => {
  const userNotifications = notificationStore[userId];
  if (!userNotifications) return false;
  
  const notification = userNotifications.find(n => n.id === notificationId);
  if (!notification) return false;
  
  notification.read = true;
  return true;
};

export const checkVaccinationReminders = (children: Child[]): void => {
  children.forEach(child => {
    child.vaccinations.forEach(vaccination => {
      if (!vaccination.completed && vaccination.dueDate) {
        const today = new Date();
        const dueDate = new Date(vaccination.dueDate);
        const daysDiff = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        
        if (daysDiff <= 1 && daysDiff >= 0) {
          createNotification({
            userId: child.parentId,
            type: 'vaccination',
            title: 'Vaccination Reminder',
            message: `${child.name}'s ${vaccination.name} vaccine is due ${daysDiff === 0 ? 'today' : 'tomorrow'}`,
            priority: 'high',
            actionUrl: `/children/${child.id}`
          });
        }
      }
    });
  });
};

export const checkAttendanceReminders = (children: Child[]): void => {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  children.forEach(child => {
    const recentAttendance = child.attendance.filter(att => {
      const attDate = new Date(att.date);
      return attDate.toDateString() === yesterday.toDateString();
    });
    
    if (recentAttendance.length === 0) {
      createNotification({
        userId: child.parentId,
        type: 'attendance',
        title: 'Attendance Update Needed',
        message: `Please update ${child.name}'s attendance for yesterday`,
        priority: 'medium',
        actionUrl: `/children/${child.id}`
      });
    }
  });
};

export const sendBillDueReminder = (userId: string, billType: string, amount: number, dueDate: Date): void => {
  const today = new Date();
  const daysDiff = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  
  if (daysDiff <= 3 && daysDiff >= 0) {
    createNotification({
      userId,
      type: 'bill_due',
      title: 'Bill Payment Due',
      message: `Your ${billType} bill of ₹${amount} is due ${daysDiff === 0 ? 'today' : `in ${daysDiff} days`}`,
      priority: daysDiff <= 1 ? 'high' : 'medium',
      actionUrl: '/payments'
    });
  }
};

// Run notification checks daily
export const startNotificationScheduler = (): void => {
  setInterval(() => {
    // In a real implementation, you would fetch all children and bills from database
    console.log('Running daily notification checks...');
  }, 24 * 60 * 60 * 1000); // Run every 24 hours
};
