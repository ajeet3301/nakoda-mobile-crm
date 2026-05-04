import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { NextRequest } from 'next/server';

const JWT_SECRET = process.env.JWT_SECRET || 'nakoda_secret_change_in_production';

export interface JWTPayload {
  userId: string;
  role: 'admin' | 'sales_1' | 'sales_2' | 'sales_3';
  email?: string;
  name: string;
}

export function signToken(payload: JWTPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch {
    return null;
  }
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function getAuthFromRequest(req: NextRequest): JWTPayload | null {
  const authHeader = req.headers.get('authorization');
  const cookieToken = req.cookies.get('nakoda_token')?.value;

  const token = authHeader?.replace('Bearer ', '') || cookieToken;
  if (!token) return null;

  return verifyToken(token);
}

export function requireRole(
  auth: JWTPayload | null,
  roles: ('admin' | 'sales_1' | 'sales_2' | 'sales_3')[]
): boolean {
  if (!auth) return false;
  return roles.includes(auth.role);
}
