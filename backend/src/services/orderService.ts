import prisma from '../utils/prisma.js';
import { AppError } from '../utils/errors.js';
import { generateOrderNumber } from '../utils/helpers.js';
import { validateCoupon } from './couponService.js';
import { getSettings, isRestaurantOpen, checkDeliveryAvailable } from './settingsService.js';
import { notificationService } from './notificationService.js';
import { PaymentMethod, OrderStatus, PaymentStatus } from '@prisma/client';

interface OrderItemInput {
  productId: string;
  quantity: number;
  optionIds: string[];
}

export async function calculateOrderPricing(
  userId: string,
  items: OrderItemInput[],
  couponCode?: string
) {
  const settings = await getSettings();
  let subtotal = 0;
  const calculatedItems: Array<{
    productId: string;
    productName: string;
    unitPrice: number;
    quantity: number;
    customizations: Array<{ name: string; price: number; optionId: string }>;
    categoryId: string;
  }> = [];

  for (const item of items) {
    const product = await prisma.product.findUnique({
      where: { id: item.productId },
      include: { customizationGroups: { include: { options: true } } },
    });

    if (!product || !product.isAvailable) {
      throw new AppError(400, 'PRODUCT_UNAVAILABLE', `${product?.name || 'Product'} is currently unavailable`);
    }

    const options = await prisma.customizationOption.findMany({
      where: { id: { in: item.optionIds }, isAvailable: true },
    });

    for (const group of product.customizationGroups) {
      if (group.required) {
        const selected = item.optionIds.filter((oid) => group.options.some((o) => o.id === oid));
        if (selected.length < group.minSelections) {
          throw new AppError(400, 'CUSTOMIZATION_REQUIRED', `Please select ${group.name} for ${product.name}`);
        }
      }
    }

    const customPrice = options.reduce((s, o) => s + o.additionalPrice, 0);
    const unitTotal = product.basePrice + customPrice;
    subtotal += unitTotal * item.quantity;

    calculatedItems.push({
      productId: product.id,
      productName: product.name,
      unitPrice: product.basePrice + customPrice,
      quantity: item.quantity,
      categoryId: product.categoryId,
      customizations: options.map((o) => ({
        name: o.name,
        price: o.additionalPrice,
        optionId: o.id,
      })),
    });
  }

  if (subtotal < settings.minOrderAmount) {
    throw new AppError(400, 'MIN_ORDER', `Minimum order amount is ₹${settings.minOrderAmount}`);
  }

  if (subtotal > settings.maxOrderAmount) {
    throw new AppError(400, 'MAX_ORDER', `Maximum order amount is ₹${settings.maxOrderAmount}`);
  }

  let discount = 0;
  let couponId: string | undefined;

  if (couponCode) {
    const categoryIds = [...new Set(calculatedItems.map((i) => i.categoryId))];
    const productIds = calculatedItems.map((i) => i.productId);
    const result = await validateCoupon(couponCode, userId, subtotal, categoryIds, productIds);
    discount = result.discount;
    couponId = result.coupon.id;
  }

  const deliveryFee =
    settings.deliveryEnabled && subtotal < settings.freeDeliveryThreshold
      ? settings.deliveryFee
      : 0;

  const taxableAmount = subtotal - discount + deliveryFee;
  const tax = Math.round((taxableAmount * settings.taxRate) / 100);
  const total = taxableAmount + tax;

  return { subtotal, discount, deliveryFee, tax, total, couponId, items: calculatedItems, settings };
}

export async function createOrder(
  userId: string,
  data: {
    addressId: string;
    paymentMethod: PaymentMethod;
    couponCode?: string;
    notes?: string;
    items?: OrderItemInput[];
  }
) {
  const settings = await getSettings();

  if (!settings.acceptOrders) {
    throw new AppError(400, 'ORDERS_DISABLED', 'We are not accepting orders at the moment');
  }

  const { open, nextOpen } = isRestaurantOpen(settings.openingHours);
  if (!open) {
    throw new AppError(400, 'RESTAURANT_CLOSED', `We're currently closed. ${nextOpen || ''}`);
  }

  const address = await prisma.address.findFirst({ where: { id: data.addressId, userId } });
  if (!address) throw new AppError(404, 'ADDRESS_NOT_FOUND', 'Delivery address not found');

  const deliverable = await checkDeliveryAvailable(address.pincode);
  if (!deliverable) {
    throw new AppError(400, 'DELIVERY_UNAVAILABLE', 'Delivery is not available to this pincode');
  }

  let items = data.items;
  if (!items || items.length === 0) {
    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: { items: { include: { customizations: true } } },
    });
    if (!cart || cart.items.length === 0) {
      throw new AppError(400, 'EMPTY_CART', 'Your cart is empty');
    }
    items = cart.items.map((i) => ({
      productId: i.productId,
      quantity: i.quantity,
      optionIds: i.customizations.map((c) => c.optionId),
    }));
  }

  const pricing = await calculateOrderPricing(userId, items, data.couponCode);

  if (data.paymentMethod === PaymentMethod.COD && !settings.codEnabled) {
    throw new AppError(400, 'COD_DISABLED', 'Cash on delivery is not available');
  }

  if (data.paymentMethod === PaymentMethod.ONLINE && !settings.onlinePaymentEnabled) {
    throw new AppError(400, 'ONLINE_DISABLED', 'Online payment is not available');
  }

  const orderNumber = generateOrderNumber();
  const addressSnapshot = JSON.stringify(address);

  const order = await prisma.$transaction(async (tx) => {
    const newOrder = await tx.order.create({
      data: {
        orderNumber,
        userId,
        addressSnapshot,
        subtotal: pricing.subtotal,
        deliveryFee: pricing.deliveryFee,
        discount: pricing.discount,
        tax: pricing.tax,
        total: pricing.total,
        couponId: pricing.couponId,
        paymentMethod: data.paymentMethod,
        paymentStatus: data.paymentMethod === PaymentMethod.COD ? PaymentStatus.PENDING : PaymentStatus.PENDING,
        orderStatus: OrderStatus.PLACED,
        notes: data.notes,
        estimatedDelivery: settings.estimatedDeliveryMins,
        items: {
          create: pricing.items.map((item) => ({
            productId: item.productId,
            productNameSnapshot: item.productName,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
            customizations: {
              create: item.customizations.map((c) => ({
                nameSnapshot: c.name,
                price: c.price,
                optionId: c.optionId,
              })),
            },
          })),
        },
      },
      include: { items: { include: { customizations: true } } },
    });

    if (pricing.couponId) {
      await tx.coupon.update({
        where: { id: pricing.couponId },
        data: { usedCount: { increment: 1 } },
      });
    }

    await tx.cartItem.deleteMany({
      where: { cart: { userId } },
    });

    return newOrder;
  });

  await notificationService.sendOrderNotification(userId, orderNumber, 'PLACED');

  return order;
}

export async function getUserOrders(userId: string, page = 1, limit = 10) {
  const skip = (page - 1) * limit;
  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where: { userId },
      include: { items: { include: { customizations: true } } },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.order.count({ where: { userId } }),
  ]);
  return { orders, total, page, totalPages: Math.ceil(total / limit) };
}

export async function getOrderById(orderId: string, userId?: string) {
  const order = await prisma.order.findFirst({
    where: userId ? { id: orderId, userId } : { id: orderId },
    include: {
      items: { include: { customizations: true, product: true } },
      payments: true,
      user: { select: { id: true, name: true, email: true, phone: true } },
    },
  });
  if (!order) throw new AppError(404, 'NOT_FOUND', 'Order not found');
  return order;
}

export async function updateOrderStatus(orderId: string, status: OrderStatus, adminId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw new AppError(404, 'NOT_FOUND', 'Order not found');

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      orderStatus: status,
      paymentStatus: status === OrderStatus.DELIVERED && order.paymentMethod === 'COD' ? PaymentStatus.PAID : undefined,
    },
    include: { items: true, user: { select: { id: true, name: true } } },
  });

  await notificationService.sendOrderNotification(order.userId, order.orderNumber, status);

  await prisma.auditLog.create({
    data: {
      adminId,
      action: 'UPDATE_ORDER_STATUS',
      entity: 'Order',
      entityId: orderId,
      details: JSON.stringify({ from: order.orderStatus, to: status }),
    },
  });

  return updated;
}

export async function reorder(userId: string, orderId: string) {
  const order = await getOrderById(orderId, userId);
  const unavailable: string[] = [];
  const added: string[] = [];

  for (const item of order.items) {
    const product = await prisma.product.findUnique({ where: { id: item.productId } });
    if (!product || !product.isAvailable) {
      unavailable.push(item.productNameSnapshot);
      continue;
    }

    const optionIds = item.customizations
      .map((c) => c.optionId)
      .filter((id): id is string => id !== null);

    await prisma.cartItem.create({
      data: {
        cart: { connect: { userId } },
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: product.basePrice,
        customizations: optionIds.length
          ? {
              create: await Promise.all(
                optionIds.map(async (oid) => {
                  const opt = await prisma.customizationOption.findUnique({ where: { id: oid } });
                  return { optionId: oid, price: opt?.additionalPrice || 0 };
                })
              ),
            }
          : undefined,
      },
    });
    added.push(product.name);
  }

  return { added, unavailable };
}
