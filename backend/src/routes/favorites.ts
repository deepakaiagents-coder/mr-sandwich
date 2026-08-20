import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { sendSuccess } from '../utils/errors.js';
import { AppError } from '../utils/errors.js';

const router = Router();
router.use(authenticate);

router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const favorites = await prisma.favorite.findMany({
      where: { userId: req.user!.id },
      include: { product: { include: { category: true } } },
      orderBy: { createdAt: 'desc' },
    });
    sendSuccess(res, { favorites });
  } catch (e) { next(e); }
});

router.post('/:productId', async (req: AuthRequest, res, next) => {
  try {
    const product = await prisma.product.findUnique({ where: { id: req.params.productId } });
    if (!product) throw new AppError(404, 'NOT_FOUND', 'Product not found');

    const favorite = await prisma.favorite.upsert({
      where: { userId_productId: { userId: req.user!.id, productId: req.params.productId } },
      create: { userId: req.user!.id, productId: req.params.productId },
      update: {},
    });
    sendSuccess(res, { favorite }, 201);
  } catch (e) { next(e); }
});

router.delete('/:productId', async (req: AuthRequest, res, next) => {
  try {
    await prisma.favorite.deleteMany({
      where: { userId: req.user!.id, productId: req.params.productId },
    });
    sendSuccess(res, { removed: true });
  } catch (e) { next(e); }
});

export default router;
