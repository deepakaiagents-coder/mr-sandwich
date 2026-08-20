import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/errors.js';
import prisma from '../utils/prisma.js';
import { Role } from '@prisma/client';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: Role;
    name: string;
  };
}

export function authenticate(req: AuthRequest, _res: Response, next: NextFunction) {
  const token =
    req.cookies?.token ||
    (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null);

  if (!token) {
    return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
  }

  try {
    const secret = process.env.JWT_SECRET || 'fallback-secret';
    const decoded = jwt.verify(token, secret) as { id: string; email: string; role: Role; name: string };
    req.user = decoded;
    next();
  } catch {
    next(new AppError(401, 'INVALID_TOKEN', 'Session expired. Please login again.'));
  }
}

export function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction) {
  const token =
    req.cookies?.token ||
    (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null);

  if (token) {
    try {
      const secret = process.env.JWT_SECRET || 'fallback-secret';
      req.user = jwt.verify(token, secret) as AuthRequest['user'];
    } catch {
      /* ignore */
    }
  }
  next();
}

export function authorize(...roles: Role[]) {
  return (req: AuthRequest, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Authentication required'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, 'FORBIDDEN', 'You do not have permission to access this resource'));
    }
    next();
  };
}

export async function auditLog(adminId: string, action: string, entity: string, entityId?: string, details?: string) {
  await prisma.auditLog.create({
    data: { adminId, action, entity, entityId, details },
  });
}
