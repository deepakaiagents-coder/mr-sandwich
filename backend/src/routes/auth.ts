import { Router } from 'express';
import { z } from 'zod';
import * as authService from '../services/authService.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { sendSuccess } from '../utils/errors.js';

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(6),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post('/register', async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const result = await authService.register(data);
    res.cookie('token', result.token, { httpOnly: true, sameSite: 'lax', maxAge: 7 * 24 * 60 * 60 * 1000 });
    sendSuccess(res, result, 201);
  } catch (e) { next(e); }
});

router.post('/login', async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);
    const result = await authService.login(data.email, data.password);
    res.cookie('token', result.token, { httpOnly: true, sameSite: 'lax', maxAge: 7 * 24 * 60 * 60 * 1000 });
    sendSuccess(res, result);
  } catch (e) { next(e); }
});

router.post('/logout', (_req, res) => {
  res.clearCookie('token');
  sendSuccess(res, { message: 'Logged out' });
});

router.post('/forgot-password', async (req, res, next) => {
  try {
    const { email } = z.object({ email: z.string().email() }).parse(req.body);
    const result = await authService.forgotPassword(email);
    sendSuccess(res, result);
  } catch (e) { next(e); }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    const { token, password } = z.object({ token: z.string(), password: z.string().min(6) }).parse(req.body);
    const result = await authService.resetPassword(token, password);
    sendSuccess(res, result);
  } catch (e) { next(e); }
});

router.get('/me', authenticate, async (req: AuthRequest, res, next) => {
  try {
    sendSuccess(res, { user: req.user });
  } catch (e) { next(e); }
});

router.put('/profile', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const data = z.object({
      name: z.string().min(2).optional(),
      phone: z.string().optional(),
      profileImage: z.string().optional(),
    }).parse(req.body);
    const user = await authService.updateProfile(req.user!.id, data);
    sendSuccess(res, { user });
  } catch (e) { next(e); }
});

router.post('/change-password', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const { currentPassword, newPassword } = z.object({
      currentPassword: z.string(),
      newPassword: z.string().min(6),
    }).parse(req.body);
    const result = await authService.changePassword(req.user!.id, currentPassword, newPassword);
    sendSuccess(res, result);
  } catch (e) { next(e); }
});

router.delete('/account', authenticate, async (req: AuthRequest, res, next) => {
  try {
    const result = await authService.deleteAccount(req.user!.id);
    res.clearCookie('token');
    sendSuccess(res, result);
  } catch (e) { next(e); }
});

export default router;
