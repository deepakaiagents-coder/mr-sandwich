import prisma from '../utils/prisma.js';
import { AppError } from '../utils/errors.js';
import { CouponType } from '@prisma/client';

export async function validateCoupon(
  code: string,
  userId: string,
  subtotal: number,
  categoryIds: string[] = [],
  productIds: string[] = []
) {
  const coupon = await prisma.coupon.findUnique({ where: { code: code.toUpperCase() } });
  if (!coupon || !coupon.isActive) {
    throw new AppError(400, 'INVALID_COUPON', 'Invalid or expired coupon code');
  }

  if (coupon.expiresAt && coupon.expiresAt < new Date()) {
    throw new AppError(400, 'COUPON_EXPIRED', 'This coupon has expired');
  }

  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    throw new AppError(400, 'COUPON_LIMIT', 'This coupon has reached its usage limit');
  }

  if (subtotal < coupon.minimumOrder) {
    throw new AppError(400, 'MIN_ORDER', `Minimum order amount is ₹${coupon.minimumOrder}`);
  }

  if (coupon.isFirstOrder) {
    const orderCount = await prisma.order.count({ where: { userId } });
    if (orderCount > 0) {
      throw new AppError(400, 'FIRST_ORDER_ONLY', 'This coupon is valid for first orders only');
    }
  }

  if (coupon.categoryId && !categoryIds.includes(coupon.categoryId)) {
    throw new AppError(400, 'COUPON_CATEGORY', 'This coupon is not valid for items in your cart');
  }

  if (coupon.productId && !productIds.includes(coupon.productId)) {
    throw new AppError(400, 'COUPON_PRODUCT', 'This coupon is not valid for items in your cart');
  }

  let discount = 0;
  if (coupon.type === CouponType.PERCENTAGE) {
    discount = (subtotal * coupon.value) / 100;
    if (coupon.maximumDiscount) discount = Math.min(discount, coupon.maximumDiscount);
  } else {
    discount = coupon.value;
  }

  discount = Math.min(discount, subtotal);

  return { coupon, discount };
}

export async function getActiveCoupons() {
  return prisma.coupon.findMany({
    where: {
      isActive: true,
      OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
    },
    select: {
      id: true,
      code: true,
      type: true,
      value: true,
      minimumOrder: true,
      maximumDiscount: true,
      isFirstOrder: true,
      expiresAt: true,
    },
  });
}
