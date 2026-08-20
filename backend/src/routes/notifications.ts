import { Router } from 'express';
import { notificationService } from '../services/notificationService.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { sendSuccess } from '../utils/errors.js';

const router = Router();
router.use(authenticate);

router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const notifications = await notificationService.getUserNotifications(req.user!.id);
    sendSuccess(res, { notifications });
  } catch (e) { next(e); }
});

router.patch('/:id/read', async (req: AuthRequest, res, next) => {
  try {
    await notificationService.markRead(req.params.id, req.user!.id);
    sendSuccess(res, { read: true });
  } catch (e) { next(e); }
});

router.post('/read-all', async (req: AuthRequest, res, next) => {
  try {
    await notificationService.markAllRead(req.user!.id);
    sendSuccess(res, { read: true });
  } catch (e) { next(e); }
});

export default router;
