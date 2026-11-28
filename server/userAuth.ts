/**
 * User Authentication (separate from admin)
 * Handles public user registration, login, JWT verification
 */
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { createUser, getUserByEmail, getUserById } from './store.js';

const JWT_SECRET = process.env.USER_JWT_SECRET || 'newsadda-user-jwt-secret-dev';
const JWT_EXPIRES = '30d';

export interface UserPayload {
  userId: string;
  email: string;
  name: string;
}

export interface UserRequest extends Request {
  user?: UserPayload;
}

export function signUserToken(payload: UserPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES });
}

export function verifyUserToken(token: string): UserPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as UserPayload;
  } catch {
    return null;
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/** Middleware: requires a logged-in user */
export async function requireUser(req: UserRequest, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  const payload = verifyUserToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  req.user = payload;
  next();
}

/** Middleware: optionally attach user (doesn't block if not logged in) */
export async function optionalUser(req: UserRequest, _res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (token) {
    const payload = verifyUserToken(token);
    if (payload) req.user = payload;
  }
  next();
}

export { createUser, getUserByEmail, getUserById };
