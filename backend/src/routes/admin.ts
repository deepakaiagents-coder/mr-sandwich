import { Router } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma.js';
import * as orderService from '../services/orderService.js';
import { updateSettings, getSettings } from '../services/settingsService.js';
import { authenticate, authorize, auditLog, AuthRequest } from '../middleware/auth.js';
import { sendSuccess } from '../utils/errors.js';
import { AppError } from '../utils/errors.js';
import { OrderStatus, Role, CouponType } from '@prisma/client';

const router = Router();
router.use(authenticate);
router.use(authorize(Role.ADMIN, Role.STAFF));

// Dashboard
router.get('/dashboard', authorize(Role.ADMIN), async (_req, res, next) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      todayOrders, todaySales, pendingOrders, preparingOrders,
      completedOrders, cancelledOrders, totalCustomers, recentOrders,
      bestSellers,
    ] = await Promise.all([
      prisma.order.count({ where: { createdAt: { gte: today } } }),
      prisma.order.aggregate({ where: { createdAt: { gte: today }, orderStatus: { not: 'CANCELLED' } }, _sum: { total: true } }),
      prisma.order.count({ where: { orderStatus: 'PLACED' } }),
      prisma.order.count({ where: { orderStatus: 'PREPARING' } }),
      prisma.order.count({ where: { orderStatus: 'DELIVERED', createdAt: { gte: today } } }),
      prisma.order.count({ where: { orderStatus: 'CANCELLED', createdAt: { gte: today } } }),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.order.findMany({ take: 10, orderBy: { createdAt: 'desc' }, include: { user: { select: { name: true } } } }),
      prisma.orderItem.groupBy({ by: ['productId'], _sum: { quantity: true }, orderBy: { _sum: { quantity: 'desc' } }, take: 5 }),
    ]);

    const productIds = bestSellers.map((b) => b.productId);
    const products = await prisma.product.findMany({ where: { id: { in: productIds } }, select: { id: true, name: true, image: true } });

    const avgOrder = todayOrders > 0 ? (todaySales._sum.total || 0) / todayOrders : 0;

    sendSuccess(res, {
      stats: {
        todayOrders,
        todaySales: todaySales._sum.total || 0,
        pendingOrders,
        preparingOrders,
        completedOrders,
        cancelledOrders,
        totalCustomers,
        avgOrderValue: Math.round(avgOrder),
      },
      recentOrders,
      bestSellers: bestSellers.map((b) => ({
        ...products.find((p) => p.id === b.productId),
        quantity: b._sum.quantity,
      })),
    });
  } catch (e) { next(e); }
});

// Analytics
router.get('/analytics', authorize(Role.ADMIN), async (req, res, next) => {
  try {
    const days = Number(req.query.days) || 30;
    const since = new Date();
    since.setDate(since.getDate() - days);

    const orders = await prisma.order.findMany({
      where: { createdAt: { gte: since } },
      select: { total: true, createdAt: true, orderStatus: true },
    });

    const revenue = orders.filter((o) => o.orderStatus !== 'CANCELLED').reduce((s, o) => s + o.total, 0);
    const totalOrders = orders.length;
    const cancelled = orders.filter((o) => o.orderStatus === 'CANCELLED').length;

    const dailyMap: Record<string, { revenue: number; orders: number }> = {};
    orders.forEach((o) => {
      const day = o.createdAt.toISOString().split('T')[0];
      if (!dailyMap[day]) dailyMap[day] = { revenue: 0, orders: 0 };
      dailyMap[day].orders++;
      if (o.orderStatus !== 'CANCELLED') dailyMap[day].revenue += o.total;
    });

    sendSuccess(res, {
      revenue,
      totalOrders,
      avgOrderValue: totalOrders ? revenue / totalOrders : 0,
      cancellationRate: totalOrders ? (cancelled / totalOrders) * 100 : 0,
      daily: Object.entries(dailyMap).map(([date, data]) => ({ date, ...data })),
    });
  } catch (e) { next(e); }
});

// Orders
router.get('/orders', async (req, res, next) => {
  try {
    const status = req.query.status as OrderStatus | undefined;
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const where = status ? { orderStatus: status } : {};
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: { user: { select: { name: true, phone: true, email: true } }, items: true },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.order.count({ where }),
    ]);

    sendSuccess(res, { orders, total, page, totalPages: Math.ceil(total / limit) });
  } catch (e) { next(e); }
});

router.get('/orders/:id', async (req, res, next) => {
  try {
    const order = await orderService.getOrderById(req.params.id);
    sendSuccess(res, { order });
  } catch (e) { next(e); }
});

router.patch('/orders/:id/status', async (req: AuthRequest, res, next) => {
  try {
    const { status } = z.object({ status: z.nativeEnum(OrderStatus) }).parse(req.body);
    const order = await orderService.updateOrderStatus(req.params.id, status, req.user!.id);
    sendSuccess(res, { order });
  } catch (e) { next(e); }
});

// Categories CRUD
router.get('/categories', authorize(Role.ADMIN), async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({ orderBy: { sortOrder: 'asc' }, include: { _count: { select: { products: true } } } });
    sendSuccess(res, { categories });
  } catch (e) { next(e); }
});

router.post('/categories', authorize(Role.ADMIN), async (req: AuthRequest, res, next) => {
  try {
    const data = z.object({ name: z.string(), description: z.string().optional(), image: z.string().optional(), icon: z.string().optional(), sortOrder: z.number().optional() }).parse(req.body);
    const category = await prisma.category.create({ data });
    await auditLog(req.user!.id, 'CREATE_CATEGORY', 'Category', category.id, JSON.stringify(data));
    sendSuccess(res, { category }, 201);
  } catch (e) { next(e); }
});

router.put('/categories/:id', authorize(Role.ADMIN), async (req: AuthRequest, res, next) => {
  try {
    const category = await prisma.category.update({ where: { id: req.params.id }, data: req.body });
    await auditLog(req.user!.id, 'UPDATE_CATEGORY', 'Category', category.id);
    sendSuccess(res, { category });
  } catch (e) { next(e); }
});

router.delete('/categories/:id', authorize(Role.ADMIN), async (req: AuthRequest, res, next) => {
  try {
    await prisma.category.delete({ where: { id: req.params.id } });
    await auditLog(req.user!.id, 'DELETE_CATEGORY', 'Category', req.params.id);
    sendSuccess(res, { deleted: true });
  } catch (e) { next(e); }
});

// Products CRUD
router.get('/products', authorize(Role.ADMIN), async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const search = req.query.search as string;
    const where = search ? { name: { contains: search } } : {};
    const [products, total] = await Promise.all([
      prisma.product.findMany({ where, include: { category: true }, skip: (page - 1) * 20, take: 20, orderBy: { createdAt: 'desc' } }),
      prisma.product.count({ where }),
    ]);
    sendSuccess(res, { products, total, page });
  } catch (e) { next(e); }
});

router.post('/products', authorize(Role.ADMIN), async (req: AuthRequest, res, next) => {
  try {
    const data = z.object({
      categoryId: z.string(), name: z.string(), slug: z.string(), description: z.string(),
      image: z.string().optional(), basePrice: z.number(), ingredients: z.string().optional(),
      isVegetarian: z.boolean().optional(), isSpicy: z.boolean().optional(),
      isBestseller: z.boolean().optional(), isNew: z.boolean().optional(),
      isAvailable: z.boolean().optional(), preparationTime: z.number().optional(),
    }).parse(req.body);
    const product = await prisma.product.create({ data });
    await auditLog(req.user!.id, 'CREATE_PRODUCT', 'Product', product.id, JSON.stringify({ name: data.name, price: data.basePrice }));
    sendSuccess(res, { product }, 201);
  } catch (e) { next(e); }
});

router.put('/products/:id', authorize(Role.ADMIN), async (req: AuthRequest, res, next) => {
  try {
    const old = await prisma.product.findUnique({ where: { id: req.params.id } });
    const product = await prisma.product.update({ where: { id: req.params.id }, data: req.body });
    if (old && req.body.basePrice && old.basePrice !== req.body.basePrice) {
      await auditLog(req.user!.id, 'UPDATE_PRODUCT_PRICE', 'Product', product.id,
        JSON.stringify({ oldPrice: old.basePrice, newPrice: req.body.basePrice }));
    }
    sendSuccess(res, { product });
  } catch (e) { next(e); }
});

router.delete('/products/:id', authorize(Role.ADMIN), async (req: AuthRequest, res, next) => {
  try {
    await prisma.product.delete({ where: { id: req.params.id } });
    await auditLog(req.user!.id, 'DELETE_PRODUCT', 'Product', req.params.id);
    sendSuccess(res, { deleted: true });
  } catch (e) { next(e); }
});

// Customizations
router.post('/products/:id/customizations', authorize(Role.ADMIN), async (req: AuthRequest, res, next) => {
  try {
    const { name, required, minSelections, maxSelections, options } = z.object({
      name: z.string(), required: z.boolean().default(false),
      minSelections: z.number().default(0), maxSelections: z.number().default(1),
      options: z.array(z.object({ name: z.string(), additionalPrice: z.number().default(0) })),
    }).parse(req.body);

    const group = await prisma.customizationGroup.create({
      data: {
        productId: req.params.id, name, required, minSelections, maxSelections,
        options: { create: options },
      },
      include: { options: true },
    });
    sendSuccess(res, { group }, 201);
  } catch (e) { next(e); }
});

// Customers
router.get('/customers', authorize(Role.ADMIN), async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const [customers, total] = await Promise.all([
      prisma.user.findMany({
        where: { role: 'CUSTOMER' },
        select: { id: true, name: true, email: true, phone: true, status: true, createdAt: true,
          _count: { select: { orders: true } },
          orders: { select: { total: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 1 },
        },
        skip: (page - 1) * 20, take: 20, orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
    ]);
    sendSuccess(res, { customers, total, page });
  } catch (e) { next(e); }
});

// Coupons
router.get('/coupons', authorize(Role.ADMIN), async (_req, res, next) => {
  try {
    const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
    sendSuccess(res, { coupons });
  } catch (e) { next(e); }
});

router.post('/coupons', authorize(Role.ADMIN), async (req: AuthRequest, res, next) => {
  try {
    const data = z.object({
      code: z.string(), type: z.nativeEnum(CouponType), value: z.number(),
      minimumOrder: z.number().default(0), maximumDiscount: z.number().optional(),
      usageLimit: z.number().optional(), isFirstOrder: z.boolean().optional(),
      expiresAt: z.string().optional(),
    }).parse(req.body);
    const coupon = await prisma.coupon.create({
      data: { ...data, code: data.code.toUpperCase(), expiresAt: data.expiresAt ? new Date(data.expiresAt) : null },
    });
    sendSuccess(res, { coupon }, 201);
  } catch (e) { next(e); }
});

router.put('/coupons/:id', authorize(Role.ADMIN), async (req, res, next) => {
  try {
    const coupon = await prisma.coupon.update({ where: { id: req.params.id }, data: req.body });
    sendSuccess(res, { coupon });
  } catch (e) { next(e); }
});

router.delete('/coupons/:id', authorize(Role.ADMIN), async (req, res, next) => {
  try {
    await prisma.coupon.delete({ where: { id: req.params.id } });
    sendSuccess(res, { deleted: true });
  } catch (e) { next(e); }
});

// Delivery zones
router.get('/delivery-zones', authorize(Role.ADMIN), async (_req, res, next) => {
  try {
    const zones = await prisma.deliveryZone.findMany();
    sendSuccess(res, { zones });
  } catch (e) { next(e); }
});

router.post('/delivery-zones', authorize(Role.ADMIN), async (req, res, next) => {
  try {
    const { name, pincodes } = z.object({ name: z.string(), pincodes: z.string() }).parse(req.body);
    const zone = await prisma.deliveryZone.create({ data: { name, pincodes } });
    sendSuccess(res, { zone }, 201);
  } catch (e) { next(e); }
});

// Settings
router.get('/settings', authorize(Role.ADMIN), async (_req, res, next) => {
  try {
    const settings = await getSettings();
    sendSuccess(res, { settings });
  } catch (e) { next(e); }
});

router.put('/settings', authorize(Role.ADMIN), async (req: AuthRequest, res, next) => {
  try {
    const settings = await updateSettings(req.body);
    await auditLog(req.user!.id, 'UPDATE_SETTINGS', 'Settings', 'default');
    sendSuccess(res, { settings });
  } catch (e) { next(e); }
});

// Audit logs
router.get('/audit-logs', authorize(Role.ADMIN), async (req, res, next) => {
  try {
    const logs = await prisma.auditLog.findMany({
      include: { admin: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    sendSuccess(res, { logs });
  } catch (e) { next(e); }
});

export default router;
