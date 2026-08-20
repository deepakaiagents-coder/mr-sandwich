import { Router } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { sendSuccess } from '../utils/errors.js';
import { AppError } from '../utils/errors.js';
import { checkDeliveryAvailable } from '../services/settingsService.js';

const router = Router();
router.use(authenticate);

const addressSchema = z.object({
  name: z.string().min(2),
  phone: z.string().min(10),
  house: z.string().min(1),
  street: z.string().min(1),
  area: z.string().min(1),
  city: z.string().min(1),
  state: z.string().min(1),
  pincode: z.string().min(6),
  landmark: z.string().optional(),
  type: z.enum(['HOME', 'WORK', 'OTHER']).default('HOME'),
  isDefault: z.boolean().optional(),
});

router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user!.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    sendSuccess(res, { addresses });
  } catch (e) { next(e); }
});

router.post('/', async (req: AuthRequest, res, next) => {
  try {
    const data = addressSchema.parse(req.body);
    const deliverable = await checkDeliveryAvailable(data.pincode);
    if (!deliverable) throw new AppError(400, 'DELIVERY_UNAVAILABLE', 'Delivery not available to this pincode');

    if (data.isDefault) {
      await prisma.address.updateMany({ where: { userId: req.user!.id }, data: { isDefault: false } });
    }

    const address = await prisma.address.create({
      data: { ...data, userId: req.user!.id },
    });
    sendSuccess(res, { address }, 201);
  } catch (e) { next(e); }
});

router.put('/:id', async (req: AuthRequest, res, next) => {
  try {
    const data = addressSchema.partial().parse(req.body);
    const existing = await prisma.address.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!existing) throw new AppError(404, 'NOT_FOUND', 'Address not found');

    if (data.isDefault) {
      await prisma.address.updateMany({ where: { userId: req.user!.id }, data: { isDefault: false } });
    }

    const address = await prisma.address.update({ where: { id: req.params.id }, data });
    sendSuccess(res, { address });
  } catch (e) { next(e); }
});

router.delete('/:id', async (req: AuthRequest, res, next) => {
  try {
    const existing = await prisma.address.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!existing) throw new AppError(404, 'NOT_FOUND', 'Address not found');
    await prisma.address.delete({ where: { id: req.params.id } });
    sendSuccess(res, { deleted: true });
  } catch (e) { next(e); }
});

router.post('/check-delivery', async (req, res, next) => {
  try {
    const { pincode } = z.object({ pincode: z.string() }).parse(req.body);
    const available = await checkDeliveryAvailable(pincode);
    sendSuccess(res, { available });
  } catch (e) { next(e); }
});

export default router;
