import { Router } from 'express';
import { z } from 'zod';
import * as cartService from '../services/cartService.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { sendSuccess } from '../utils/errors.js';

const router = Router();

router.use(authenticate);

router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const cart = await cartService.getCart(req.user!.id);
    sendSuccess(res, { cart });
  } catch (e) { next(e); }
});

router.post('/items', async (req: AuthRequest, res, next) => {
  try {
    const { productId, quantity, optionIds } = z.object({
      productId: z.string(),
      quantity: z.number().int().min(1).default(1),
      optionIds: z.array(z.string()).default([]),
    }).parse(req.body);
    const item = await cartService.addToCart(req.user!.id, productId, quantity, optionIds);
    sendSuccess(res, { item }, 201);
  } catch (e) { next(e); }
});

router.put('/items/:id', async (req: AuthRequest, res, next) => {
  try {
    const { quantity } = z.object({ quantity: z.number().int() }).parse(req.body);
    const item = await cartService.updateCartItem(req.user!.id, req.params.id, quantity);
    sendSuccess(res, { item });
  } catch (e) { next(e); }
});

router.delete('/items/:id', async (req: AuthRequest, res, next) => {
  try {
    const result = await cartService.removeCartItem(req.user!.id, req.params.id);
    sendSuccess(res, result);
  } catch (e) { next(e); }
});

router.delete('/', async (req: AuthRequest, res, next) => {
  try {
    const result = await cartService.clearCart(req.user!.id);
    sendSuccess(res, result);
  } catch (e) { next(e); }
});

export default router;
