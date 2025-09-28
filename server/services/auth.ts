import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { User } from '@shared/schema';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-key';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

export interface JWTPayload {
  userId: string;
  username: string;
  email: string;
}

export const hashPassword = async (password: string): Promise<string> => {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(password, salt);
};

export const comparePassword = async (password: string, hashedPassword: string): Promise<boolean> => {
  return bcrypt.compare(password, hashedPassword);
};

export const generateToken = (user: User): string => {
  const payload: JWTPayload = {
    userId: user.id,
    username: user.username,
    email: user.email
  };
  
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
};

export const verifyToken = (token: string): JWTPayload => {
  return jwt.verify(token, JWT_SECRET) as JWTPayload;
};

export const hashPin = async (pin: string): Promise<string> => {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(pin, salt);
};

export const comparePin = async (pin: string, hashedPin: string): Promise<boolean> => {
  return bcrypt.compare(pin, hashedPin);
};

export const extractStateFromAadhaar = (aadhaarNumber: string): string => {
  // First 2 digits of Aadhaar indicate the state
  const stateCode = aadhaarNumber.substring(0, 2);
  const stateMap: Record<string, string> = {
    '11': 'Delhi',
    '12': 'Haryana',
    '13': 'Punjab',
    '14': 'Chandigarh',
    '15': 'Himachal Pradesh',
    '16': 'Jammu and Kashmir',
    '21': 'Uttar Pradesh',
    '22': 'Uttarakhand',
    '23': 'Bihar',
    '24': 'Jharkhand',
    '25': 'West Bengal',
    '26': 'Odisha',
    '27': 'Sikkim',
    '28': 'Arunachal Pradesh',
    '29': 'Nagaland',
    '30': 'Manipur',
    '31': 'Mizoram',
    '32': 'Tripura',
    '33': 'Meghalaya',
    '34': 'Assam',
    '35': 'Rajasthan',
    '36': 'Gujarat',
    '37': 'Dadra and Nagar Haveli',
    '38': 'Daman and Diu',
    '39': 'Maharashtra',
    '40': 'Goa',
    '41': 'Andhra Pradesh',
    '42': 'Karnataka',
    '43': 'Kerala',
    '44': 'Tamil Nadu',
    '45': 'Puducherry',
    '46': 'Telangana',
    '47': 'Andaman and Nicobar Islands',
    '48': 'Lakshadweep',
    '49': 'Chhattisgarh',
    '50': 'Madhya Pradesh'
  };
  
  return stateMap[stateCode] || 'Unknown';
};
