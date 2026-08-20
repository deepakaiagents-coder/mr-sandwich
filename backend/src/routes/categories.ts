import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { sendSuccess } from '../utils/errors.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { products: { where: { isAvailable: true } } } } },
    });
    sendSuccess(res, { categories });
  } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const category = await prisma.category.findUnique({
      where: { id: req.params.id },
      include: { products: { where: { isAvailable: true } } },
    });
    if (!category) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Category not found' } });
    sendSuccess(res, { category });
  } catch (e) { next(e); }
});

export default router;
