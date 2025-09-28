import { Request, Response } from 'express';
import { storage } from '../storage';
import { hashPassword, comparePassword, generateToken, extractStateFromAadhaar, hashPin } from '../services/auth';
import { createOTP, verifyOTP } from '../services/otp';
import { RegisterUser, LoginUser, VerifyOTP } from '@shared/schema';
import { AuthenticatedRequest } from '../middleware/auth';

export const register = async (req: Request<{}, {}, RegisterUser>, res: Response): Promise<void> => {
  try {
    const { username, email, password, aadhaarNumber, phoneNumber, name, address } = req.body;
    
    // Check if user already exists
    const existingUser = await storage.checkUserExists(username, email, aadhaarNumber, phoneNumber);
    
    if (existingUser) {
      res.status(400).json({ message: 'User with this username, email, Aadhaar, or phone number already exists' });
      return;
    }
    
    // Detect state from Aadhaar
    const detectedState = extractStateFromAadhaar(aadhaarNumber);
    const updatedAddress = { ...address, state: detectedState };
    
    // Hash password
    const hashedPassword = await hashPassword(password);
    
    // Create user
    const user = await storage.createUser({
      username,
      email,
      password: hashedPassword,
      aadhaarNumber,
      phoneNumber,
      name,
      address: updatedAddress
    });
    
    // Generate OTP
    const otp = await createOTP(user.id, 'registration');
    
    res.status(201).json({
      message: 'User registered successfully. Please verify OTP to activate your account.',
      userId: user.id,
      otpSent: true
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const login = async (req: Request<{}, {}, LoginUser>, res: Response): Promise<void> => {
  try {
    const { username, password, otp } = req.body;
    
    // Find user (try username, email, or phone)
    let user = await storage.getUserByUsername(username);
    if (!user) {
      user = await storage.getUserByEmail(username);
    }
    if (!user) {
      user = await storage.getUserByPhone(username);
    }
    
    if (!user) {
      res.status(401).json({ message: 'Invalid credentials' });
      return;
    }
    
    // Check password
    const isPasswordValid = await comparePassword(password, user.password);
    if (!isPasswordValid) {
      res.status(401).json({ message: 'Invalid credentials' });
      return;
    }
    
    // If OTP is not provided, send OTP
    if (!otp) {
      await createOTP(user.id, 'login');
      res.status(200).json({
        message: 'OTP sent to your registered phone number',
        requiresOTP: true,
        userId: user.id
      });
      return;
    }
    
    // Verify OTP
    try {
      await verifyOTP({
        userId: user.id,
        otp,
        type: 'login'
      });
    } catch (otpError) {
      res.status(400).json({ message: (otpError as Error).message });
      return;
    }
    
    // Generate JWT token
    const token = generateToken({
      id: user.id,
      username: user.username,
      email: user.email,
      aadhaarNumber: user.aadhaarNumber,
      phoneNumber: user.phoneNumber,
      name: user.name,
      address: user.address,
      isVerified: user.isVerified,
      otpVerified: true,
      biometricEnabled: user.biometricEnabled,
      pinEnabled: user.pinEnabled,
      createdAt: user.createdAt || new Date(),
      updatedAt: user.updatedAt || new Date()
    });
    
    // Update OTP verification status
    await storage.updateUser(user.id, { otpVerified: true });
    
    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        name: user.name,
        isVerified: user.isVerified,
        otpVerified: true
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const verifyRegistrationOTP = async (req: Request<{}, {}, VerifyOTP>, res: Response): Promise<void> => {
  try {
    const { userId, otp, type } = req.body;
    
    // Verify OTP
    await verifyOTP({ userId, otp, type });
    
    // Update user verification status
    await storage.updateUser(userId, { 
      isVerified: true,
      otpVerified: true 
    });
    
    res.json({ message: 'OTP verified successfully. Account activated.' });
  } catch (error) {
    res.status(400).json({ message: (error as Error).message });
  }
};

export const resendOTP = async (req: Request<{}, {}, { userId: string; type: 'registration' | 'login' | 'payment' | 'password_reset' }>, res: Response): Promise<void> => {
  try {
    const { userId, type } = req.body;
    
    const otp = await createOTP(userId, type);
    
    res.json({ message: 'OTP sent successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to send OTP' });
  }
};

export const setupPIN = async (req: AuthenticatedRequest<{}, {}, { pin: string }>, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }
    
    const { pin } = req.body;
    
    if (pin.length !== 4 || !/^\d+$/.test(pin)) {
      res.status(400).json({ message: 'PIN must be 4 digits' });
      return;
    }
    
    const hashedPin = await hashPin(pin);
    
    await storage.updateUser(req.user.userId, {
      pin: hashedPin,
      pinEnabled: true
    });
    
    res.json({ message: 'PIN setup successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to setup PIN' });
  }
};

export const getCurrentUser = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }
    
    const user = await storage.getUser(req.user.userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }
    
    // Remove sensitive fields
    const { password, pin, ...safeUser } = user;
    
    res.json({ user: safeUser });
  } catch (error) {
    res.status(500).json({ message: 'Failed to get user data' });
  }
};
