import { Router } from 'express';
import { z } from 'zod';
import prisma from '../utils/prisma.js';
import * as orderService from '../services/orderService.js';
import * as paymentService from '../services/paymentService.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { sendSuccess } from '../utils/errors.js';
import { validateCoupon, getActiveCoupons } from '../services/couponService.js';

const router = Router();

router.use(authenticate);

router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const result = await orderService.getUserOrders(req.user!.id, page);
    sendSuccess(res, result);
  } catch (e) { next(e); }
});

router.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const order = await orderService.getOrderById(req.params.id, req.user!.id);
    sendSuccess(res, { order });
  } catch (e) { next(e); }
});

router.post('/', async (req: AuthRequest, res, next) => {
  try {
    const data = z.object({
      addressId: z.string(),
      paymentMethod: z.enum(['ONLINE', 'COD']),
      couponCode: z.string().optional(),
      notes: z.string().optional(),
    }).parse(req.body);
    const order = await orderService.createOrder(req.user!.id, data);
    sendSuccess(res, { order }, 201);
  } catch (e) { next(e); }
});

router.post('/:id/reorder', async (req: AuthRequest, res, next) => {
  try {
    const result = await orderService.reorder(req.user!.id, req.params.id);
    sendSuccess(res, result);
  } catch (e) { next(e); }
});

router.post('/validate-pricing', async (req: AuthRequest, res, next) => {
  try {
    const { items, couponCode } = z.object({
      items: z.array(z.object({
        productId: z.string(),
        quantity: z.number(),
        optionIds: z.array(z.string()),
      })).optional(),
      couponCode: z.string().optional(),
    }).parse(req.body);

    let orderItems = items;
    if (!orderItems) {
      const cart = await prisma.cart.findUnique({
        where: { userId: req.user!.id },
        include: { items: { include: { customizations: true } } },
      });
      orderItems = cart?.items.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
        optionIds: i.customizations.map((c) => c.optionId),
      })) || [];
    }

    const pricing = await orderService.calculateOrderPricing(req.user!.id, orderItems, couponCode);
    sendSuccess(res, { pricing });
  } catch (e) { next(e); }
});

router.post('/payment/initiate', async (req: AuthRequest, res, next) => {
  try {
    const { orderId } = z.object({ orderId: z.string() }).parse(req.body);
    const result = await paymentService.initiatePayment(orderId, req.user!.id);
    sendSuccess(res, result);
  } catch (e) { next(e); }
});

router.post('/payment/verify', async (req: AuthRequest, res, next) => {
  try {
    const result = await paymentService.verifyPayment(req.body);
    sendSuccess(res, result);
  } catch (e) { next(e); }
});

router.get('/coupons/available', async (_req, res, next) => {
  try {
    const coupons = await getActiveCoupons();
    sendSuccess(res, { coupons });
  } catch (e) { next(e); }
});

router.post('/coupons/validate', async (req: AuthRequest, res, next) => {
  try {
    const { code, subtotal } = z.object({ code: z.string(), subtotal: z.number() }).parse(req.body);
    const result = await validateCoupon(code, req.user!.id, subtotal);
    sendSuccess(res, result);
  } catch (e) { next(e); }
});

export default router;
