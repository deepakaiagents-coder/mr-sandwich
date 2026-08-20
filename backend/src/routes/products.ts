import { Router } from 'express';
import prisma from '../utils/prisma.js';
import { sendSuccess } from '../utils/errors.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const { search, category, vegetarian, bestseller, isNew, minPrice, maxPrice, sort = 'recommended', page = '1', limit = '20' } = req.query;

    const where: Record<string, unknown> = { isAvailable: true };

    if (search) {
      where.OR = [
        { name: { contains: String(search) } },
        { description: { contains: String(search) } },
        { ingredients: { contains: String(search) } },
      ];
    }
    if (category) where.categoryId = String(category);
    if (vegetarian === 'true') where.isVegetarian = true;
    if (bestseller === 'true') where.isBestseller = true;
    if (isNew === 'true') where.isNew = true;
    if (minPrice) where.basePrice = { ...(where.basePrice as object || {}), gte: Number(minPrice) };
    if (maxPrice) where.basePrice = { ...(where.basePrice as object || {}), lte: Number(maxPrice) };

    const orderBy: Record<string, string> = {};
    switch (sort) {
      case 'price_asc': orderBy.basePrice = 'asc'; break;
      case 'price_desc': orderBy.basePrice = 'desc'; break;
      case 'newest': orderBy.createdAt = 'desc'; break;
      case 'popular': orderBy.rating = 'desc'; break;
      default: orderBy.isBestseller = 'desc'; break;
    }

    const skip = (Number(page) - 1) * Number(limit);
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { category: true },
        orderBy,
        skip,
        take: Number(limit),
      }),
      prisma.product.count({ where }),
    ]);

    sendSuccess(res, { products, total, page: Number(page), totalPages: Math.ceil(total / Number(limit)) });
  } catch (e) { next(e); }
});

router.get('/bestsellers', async (_req, res, next) => {
  try {
    const products = await prisma.product.findMany({
      where: { isBestseller: true, isAvailable: true },
      include: { category: true },
      take: 12,
      orderBy: { rating: 'desc' },
    });
    sendSuccess(res, { products });
  } catch (e) { next(e); }
});

router.get('/search/suggestions', async (req, res, next) => {
  try {
    const q = String(req.query.q || '');
    if (q.length < 2) return sendSuccess(res, { suggestions: [] });

    const products = await prisma.product.findMany({
      where: { isAvailable: true, name: { contains: q } },
      select: { id: true, name: true, slug: true, image: true, basePrice: true },
      take: 8,
    });
    sendSuccess(res, { suggestions: products });
  } catch (e) { next(e); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const product = await prisma.product.findFirst({
      where: { OR: [{ id: req.params.id }, { slug: req.params.id }] },
      include: {
        category: true,
        customizationGroups: {
          include: { options: { where: { isAvailable: true }, orderBy: { sortOrder: 'asc' } } },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });
    if (!product) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Product not found' } });
    sendSuccess(res, { product });
  } catch (e) { next(e); }
});

export default router;
