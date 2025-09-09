import * as jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';

const JWT_SECRET = process.env.JWT_SECRET || 'change_me';
const ADMIN_COOKIE = process.env.ADMIN_COOKIE_NAME || 'admin_access';
const USER_COOKIE = process.env.USER_COOKIE_NAME || 'access_token';

export const cookies = { ADMIN_COOKIE, USER_COOKIE };

export interface AdminPayload {
  sub: string;
  email: string;
  role: 'ADMIN';
}

export interface UserPayload {
  sub: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

export function signAccess(payload: AdminPayload | UserPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '8h' });
}

export function verifyAccess(token: string): AdminPayload | UserPayload {
  return jwt.verify(token, JWT_SECRET) as AdminPayload | UserPayload;
}

// Admin cookie functions
export function setAdminCookie(res: Response, token: string) {
  res.cookie(ADMIN_COOKIE, token, { 
    httpOnly: true, 
    sameSite: 'lax', 
    secure: false, 
    maxAge: 8 * 60 * 60 * 1000, // 8 hours
    domain: process.env.COOKIE_DOMAIN 
  });
}

export function clearAdminCookie(res: Response) {
  res.clearCookie(ADMIN_COOKIE, { 
    sameSite: 'lax', 
    secure: false, 
    domain: process.env.COOKIE_DOMAIN 
  });
}

// User cookie functions
export function setUserCookie(res: Response, token: string) {
  res.cookie(USER_COOKIE, token, { 
    httpOnly: true, 
    sameSite: 'lax', 
    secure: false, 
    maxAge: 2 * 60 * 60 * 1000, // 2 hours
    domain: process.env.COOKIE_DOMAIN 
  });
}

export function clearUserCookie(res: Response) {
  res.clearCookie(USER_COOKIE, { 
    sameSite: 'lax', 
    secure: false, 
    domain: process.env.COOKIE_DOMAIN 
  });
}

