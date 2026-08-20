import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import prisma from '../utils/prisma.js';
import { AppError } from '../utils/errors.js';
import { Role } from '@prisma/client';

const SALT_ROUNDS = 12;

function signToken(user: { id: string; email: string; role: Role; name: string }) {
  const secret = process.env.JWT_SECRET || 'fallback-secret';
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, name: user.name },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

export async function register(data: { name: string; email: string; phone?: string; password: string }) {
  const existing = await prisma.user.findUnique({ where: { email: data.email.toLowerCase() } });
  if (existing) throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists');

  const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
  const user = await prisma.user.create({
    data: {
      name: data.name,
      email: data.email.toLowerCase(),
      phone: data.phone,
      passwordHash,
      role: Role.CUSTOMER,
    },
    select: { id: true, name: true, email: true, phone: true, role: true, profileImage: true },
  });

  await prisma.cart.create({ data: { userId: user.id } });

  const token = signToken({ ...user, role: user.role });
  return { user, token };
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  if (user.status !== 'ACTIVE') throw new AppError(403, 'ACCOUNT_INACTIVE', 'Your account is inactive');

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');

  const token = signToken({ id: user.id, email: user.email, role: user.role, name: user.name });
  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      profileImage: user.profileImage,
    },
    token,
  };
}

export async function forgotPassword(email: string) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) return { message: 'If an account exists, a reset link has been sent' };

  const token = uuidv4();
  await prisma.passwordReset.create({
    data: {
      email: user.email,
      token,
      expiresAt: new Date(Date.now() + 3600000),
    },
  });

  return { message: 'If an account exists, a reset link has been sent', resetToken: token };
}

export async function resetPassword(token: string, newPassword: string) {
  const reset = await prisma.passwordReset.findUnique({ where: { token } });
  if (!reset || reset.used || reset.expiresAt < new Date()) {
    throw new AppError(400, 'INVALID_TOKEN', 'Invalid or expired reset token');
  }

  const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await prisma.user.update({ where: { email: reset.email }, data: { passwordHash } });
  await prisma.passwordReset.update({ where: { id: reset.id }, data: { used: true } });

  return { message: 'Password reset successfully' };
}

export async function updateProfile(userId: string, data: { name?: string; phone?: string; profileImage?: string }) {
  return prisma.user.update({
    where: { id: userId },
    data,
    select: { id: true, name: true, email: true, phone: true, role: true, profileImage: true },
  });
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) throw new AppError(401, 'INVALID_PASSWORD', 'Current password is incorrect');

  const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await prisma.user.update({ where: { id: userId }, data: { passwordHash } });
  return { message: 'Password changed successfully' };
}

export async function deleteAccount(userId: string) {
  await prisma.user.delete({ where: { id: userId } });
  return { message: 'Account deleted successfully' };
}
