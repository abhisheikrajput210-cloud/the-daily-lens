import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { createClient } from '@supabase/supabase-js';

const DEMO_SECRET = process.env.ADMIN_SESSION_SECRET || 'newsadda-local-dev-secret';

export interface AuthenticatedRequest extends Request {
  adminUser?: {
    id: string;
    email: string;
    mode: 'supabase' | 'demo';
  };
}

export function signDemoToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ email, role: 'admin', exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', DEMO_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyDemoToken(token: string): { email: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', DEMO_SECRET).update(payload).digest('base64url');
  if (sig !== expected) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      email: string;
      exp: number;
    };
    if (decoded.exp < Date.now()) return null;
    return { email: decoded.email };
  } catch {
    return null;
  }
}

export async function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in as admin.' });
    return;
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY?.trim();

  if (supabaseUrl && supabaseAnonKey) {
    try {
      const sb = createClient(supabaseUrl, supabaseAnonKey, {
        auth: { persistSession: false },
      });
      const { data, error } = await sb.auth.getUser(token);
      if (error || !data.user) {
        res.status(401).json({ error: 'Invalid or expired Supabase session.' });
        return;
      }
      req.adminUser = {
        id: data.user.id,
        email: data.user.email || 'admin',
        mode: 'supabase',
      };
      next();
      return;
    } catch {
      res.status(401).json({ error: 'Authentication verification failed.' });
      return;
    }
  }

  const demo = verifyDemoToken(token);
  if (!demo) {
    res.status(401).json({ error: 'Invalid or expired admin session.' });
    return;
  }

  req.adminUser = { id: 'demo-admin', email: demo.email, mode: 'demo' };
  next();
}
