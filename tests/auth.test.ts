import { describe, it, expect } from 'vitest';
import {
  hashPassword,
  comparePassword,
  generateToken,
  verifyToken,
  generatePasswordResetToken,
  verifyPasswordResetToken,
  generateEmailVerificationToken,
  verifyEmailVerificationToken,
  hasRequiredRole,
} from '../src/lib/auth';

describe('Authentication & Security Utilities', () => {
  it('should hash and correctly verify passwords', async () => {
    const password = 'NextGenSecretPassword@2026';
    const hash = await hashPassword(password);

    expect(hash).toBeDefined();
    expect(hash).not.toBe(password);

    const isMatch = await comparePassword(password, hash);
    expect(isMatch).toBe(true);

    const isWrongMatch = await comparePassword('WrongPassword', hash);
    expect(isWrongMatch).toBe(false);
  });

  it('should sign and verify JWT session payloads', () => {
    const payload = {
      userId: 'test-user-id-12345',
      email: 'aarav@nextgentestingacademy.com',
      fullName: 'Aarav Patel',
      roles: ['LEARNER'],
    };

    const token = generateToken(payload);
    expect(token).toBeDefined();

    const decoded = verifyToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.userId).toBe(payload.userId);
    expect(decoded?.email).toBe(payload.email);
    expect(decoded?.roles).toContain('LEARNER');
  });

  it('should reject invalid or tampered tokens', () => {
    const invalidToken = 'invalid.jwt.token.string';
    const decoded = verifyToken(invalidToken);
    expect(decoded).toBeNull();
  });

  it('should generate and verify single-use password reset tokens', () => {
    const userId = 'usr-reset-123';
    const email = 'reset.student@ngta.com';

    const token = generatePasswordResetToken(userId, email);
    expect(token).toBeDefined();

    const verified = verifyPasswordResetToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.userId).toBe(userId);
    expect(verified?.email).toBe(email);
    expect(verified?.purpose).toBe('password_reset');

    const fakeToken = 'fake.token.string';
    expect(verifyPasswordResetToken(fakeToken)).toBeNull();
  });

  it('should generate and verify email verification tokens', () => {
    const userId = 'usr-verify-456';
    const email = 'verify.student@ngta.com';

    const token = generateEmailVerificationToken(userId, email);
    expect(token).toBeDefined();

    const verified = verifyEmailVerificationToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.userId).toBe(userId);
    expect(verified?.email).toBe(email);
    expect(verified?.purpose).toBe('email_verification');
  });

  it('should properly enforce Role-Based Access Control (RBAC) rules', () => {
    const learnerRoles = ['LEARNER'];
    const instructorRoles = ['INSTRUCTOR'];
    const adminRoles = ['ADMIN'];
    const superAdminRoles = ['SUPER_ADMIN'];

    // Admin routes protection
    expect(hasRequiredRole(learnerRoles, ['ADMIN', 'SUPER_ADMIN'])).toBe(false);
    expect(hasRequiredRole(instructorRoles, ['ADMIN', 'SUPER_ADMIN'])).toBe(false);
    expect(hasRequiredRole(adminRoles, ['ADMIN', 'SUPER_ADMIN'])).toBe(true);
    expect(hasRequiredRole(superAdminRoles, ['ADMIN', 'SUPER_ADMIN'])).toBe(true);

    // Instructor routes protection
    expect(hasRequiredRole(learnerRoles, ['INSTRUCTOR', 'ADMIN'])).toBe(false);
    expect(hasRequiredRole(instructorRoles, ['INSTRUCTOR', 'ADMIN'])).toBe(true);
    expect(hasRequiredRole(adminRoles, ['INSTRUCTOR', 'ADMIN'])).toBe(true);
    expect(hasRequiredRole(superAdminRoles, ['INSTRUCTOR', 'ADMIN'])).toBe(true);
  });
});
