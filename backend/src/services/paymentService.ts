import Razorpay from 'razorpay';
import crypto from 'crypto';
import prisma from '../utils/prisma.js';
import { AppError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';
import { PaymentStatus, OrderStatus } from '@prisma/client';

function getRazorpay() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return null;
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

export async function initiatePayment(orderId: string, userId: string) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
  });

  if (!order) throw new AppError(404, 'NOT_FOUND', 'Order not found');
  if (order.paymentStatus === PaymentStatus.PAID) {
    throw new AppError(400, 'ALREADY_PAID', 'Order is already paid');
  }

  const razorpay = getRazorpay();

  if (!razorpay) {
    const payment = await prisma.payment.create({
      data: {
        orderId,
        amount: order.total,
        status: PaymentStatus.PAID,
        transactionId: `demo_${Date.now()}`,
        provider: 'demo',
      },
    });

    await prisma.order.update({
      where: { id: orderId },
      data: { paymentStatus: PaymentStatus.PAID, orderStatus: OrderStatus.CONFIRMED },
    });

    logger.info('Demo payment completed', { orderId, paymentId: payment.id });
    return { demo: true, paymentId: payment.id, orderId };
  }

  const razorpayOrder = await razorpay.orders.create({
    amount: Math.round(order.total * 100),
    currency: 'INR',
    receipt: order.orderNumber,
  });

  const payment = await prisma.payment.create({
    data: {
      orderId,
      amount: order.total,
      razorpayOrderId: razorpayOrder.id,
      status: PaymentStatus.PENDING,
    },
  });

  return {
    razorpayOrderId: razorpayOrder.id,
    amount: order.total,
    currency: 'INR',
    keyId: process.env.RAZORPAY_KEY_ID,
    paymentId: payment.id,
    orderNumber: order.orderNumber,
  };
}

export async function verifyPayment(data: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) throw new AppError(500, 'PAYMENT_CONFIG', 'Payment gateway not configured');

  const body = `${data.razorpay_order_id}|${data.razorpay_payment_id}`;
  const expectedSignature = crypto.createHmac('sha256', secret).update(body).digest('hex');

  if (expectedSignature !== data.razorpay_signature) {
    throw new AppError(400, 'PAYMENT_FAILED', 'Payment verification failed');
  }

  const payment = await prisma.payment.findFirst({
    where: { razorpayOrderId: data.razorpay_order_id },
  });

  if (!payment) throw new AppError(404, 'NOT_FOUND', 'Payment record not found');

  await prisma.$transaction([
    prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.PAID,
        transactionId: data.razorpay_payment_id,
      },
    }),
    prisma.order.update({
      where: { id: payment.orderId },
      data: {
        paymentStatus: PaymentStatus.PAID,
        orderStatus: OrderStatus.CONFIRMED,
      },
    }),
  ]);

  logger.info('Payment verified', { orderId: payment.orderId, transactionId: data.razorpay_payment_id });

  return { success: true, orderId: payment.orderId };
}

export async function handleWebhook(body: string, signature: string) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) return { received: true };

  const expected = crypto.createHmac('sha256', webhookSecret).update(body).digest('hex');
  if (expected !== signature) {
    throw new AppError(400, 'INVALID_WEBHOOK', 'Invalid webhook signature');
  }

  const event = JSON.parse(body);
  if (event.event === 'payment.captured') {
    const paymentEntity = event.payload.payment.entity;
    await verifyPayment({
      razorpay_order_id: paymentEntity.order_id,
      razorpay_payment_id: paymentEntity.id,
      razorpay_signature: signature,
    });
  }

  return { received: true };
}
