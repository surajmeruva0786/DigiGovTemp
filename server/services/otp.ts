import crypto from 'crypto';
import { OTP, VerifyOTP } from '@shared/schema';

interface OTPStore {
  [key: string]: {
    otp: string;
    type: string;
    expiresAt: Date;
    attempts: number;
  };
}

const otpStore: OTPStore = {};

export const generateOTP = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

export const createOTP = async (userId: string, type: 'registration' | 'login' | 'payment' | 'password_reset'): Promise<string> => {
  const otp = generateOTP();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
  
  const otpKey = `${userId}-${type}`;
  otpStore[otpKey] = {
    otp,
    type,
    expiresAt,
    attempts: 0
  };
  
  // In a real implementation, you would send this OTP via SMS/Email
  console.log(`OTP for ${userId} (${type}): ${otp}`);
  
  return otp;
};

export const verifyOTP = async (data: VerifyOTP): Promise<boolean> => {
  const otpKey = `${data.userId}-${data.type}`;
  const storedOTP = otpStore[otpKey];
  
  if (!storedOTP) {
    throw new Error('OTP not found or expired');
  }
  
  if (new Date() > storedOTP.expiresAt) {
    delete otpStore[otpKey];
    throw new Error('OTP expired');
  }
  
  if (storedOTP.attempts >= 3) {
    delete otpStore[otpKey];
    throw new Error('Maximum OTP attempts exceeded');
  }
  
  storedOTP.attempts++;
  
  if (storedOTP.otp !== data.otp) {
    if (storedOTP.attempts >= 3) {
      delete otpStore[otpKey];
    }
    throw new Error('Invalid OTP');
  }
  
  // OTP verified successfully
  delete otpStore[otpKey];
  return true;
};

export const cleanupExpiredOTPs = (): void => {
  const now = new Date();
  for (const key in otpStore) {
    if (otpStore[key].expiresAt < now) {
      delete otpStore[key];
    }
  }
};

// Cleanup expired OTPs every 5 minutes
setInterval(cleanupExpiredOTPs, 5 * 60 * 1000);
