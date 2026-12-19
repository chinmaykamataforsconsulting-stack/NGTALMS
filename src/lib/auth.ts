import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from './prisma';

const JWT_SECRET = process.env.JWT_SECRET || 'ngta_lms_super_secure_jwt_secret_key_2026_dev_key';

export interface UserSessionPayload {
  userId: string;
  email: string;
  fullName: string;
  roles: string[]; // ['SUPER_ADMIN', 'ADMIN', 'INSTRUCTOR', 'CONTENT_MANAGER', 'SUPPORT_STAFF', 'LEARNER', 'GUEST']
}

export interface PasswordResetPayload {
  userId: string;
  email: string;
  purpose: 'password_reset';
}

export interface EmailVerificationPayload {
  userId: string;
  email: string;
  purpose: 'email_verification';
}

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function generateToken(payload: UserSessionPayload, expiresIn: string = '7d'): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: expiresIn as any });
}

export function verifyToken(token: string): UserSessionPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as UserSessionPayload;
  } catch {
    return null;
  }
}

export function generatePasswordResetToken(userId: string, email: string): string {
  const payload: PasswordResetPayload = {
    userId,
    email,
    purpose: 'password_reset',
  };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });
}

export function verifyPasswordResetToken(token: string): PasswordResetPayload | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as PasswordResetPayload;
    if (payload.purpose !== 'password_reset') return null;
    return payload;
  } catch {
    return null;
  }
}

export function generateEmailVerificationToken(userId: string, email: string): string {
  const payload: EmailVerificationPayload = {
    userId,
    email,
    purpose: 'email_verification',
  };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '24h' });
}

export function verifyEmailVerificationToken(token: string): EmailVerificationPayload | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as EmailVerificationPayload;
    if (payload.purpose !== 'email_verification') return null;
    return payload;
  } catch {
    return null;
  }
}

export function hasRequiredRole(userRoles: string[], allowedRoles: string[]): boolean {
  if (userRoles.includes('SUPER_ADMIN')) return true;
  return userRoles.some((role) => allowedRoles.includes(role));
}

export async function recordSecurityAudit(params: {
  userId?: string | null;
  action: string;
  entity: string;
  entityId?: string;
  actor?: string;
  ipAddress?: string;
  metadata?: any;
}) {
  try {
    const meta = {
      ...(params.metadata || {}),
      ...(params.actor ? { actor: params.actor } : {}),
    };
    await prisma.auditEvent.create({
      data: {
        actorUserId: params.userId || null,
        action: params.action,
        entityType: params.entity,
        entityId: params.entityId || 'N/A',
        ipAddress: params.ipAddress || '127.0.0.1',
        metadata: JSON.stringify(meta),
      },
    });
  } catch (err) {
    console.error('Failed to log security audit event:', err);
  }
}
