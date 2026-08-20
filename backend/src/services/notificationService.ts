import prisma from '../utils/prisma.js';
import { NotificationType } from '@prisma/client';
import { logger } from '../utils/logger.js';

export interface NotificationPayload {
  userId: string;
  title: string;
  message: string;
  type: NotificationType;
}

class NotificationService {
  async send(payload: NotificationPayload) {
    const notification = await prisma.notification.create({ data: payload });
    logger.info('Notification created', { userId: payload.userId, type: payload.type });
    return notification;
  }

  async sendOrderNotification(userId: string, orderNumber: string, status: string) {
    const typeMap: Record<string, NotificationType> = {
      PLACED: NotificationType.ORDER_PLACED,
      CONFIRMED: NotificationType.ORDER_CONFIRMED,
      PREPARING: NotificationType.ORDER_PREPARING,
      READY: NotificationType.ORDER_READY,
      OUT_FOR_DELIVERY: NotificationType.OUT_FOR_DELIVERY,
      DELIVERED: NotificationType.DELIVERED,
      CANCELLED: NotificationType.CANCELLED,
    };

    const titleMap: Record<string, string> = {
      PLACED: 'Order Placed 🎉',
      CONFIRMED: 'Order Confirmed',
      PREPARING: 'Preparing Your Order',
      READY: 'Order Ready',
      OUT_FOR_DELIVERY: 'Out for Delivery',
      DELIVERED: 'Order Delivered',
      CANCELLED: 'Order Cancelled',
    };

    const type = typeMap[status] || NotificationType.SYSTEM;
    const title = titleMap[status] || 'Order Update';

    return this.send({
      userId,
      title,
      message: `Your order #${orderNumber} status: ${status.replace(/_/g, ' ')}`,
      type,
    });
  }

  async getUserNotifications(userId: string, limit = 50) {
    return prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  async markRead(id: string, userId: string) {
    return prisma.notification.updateMany({
      where: { id, userId },
      data: { readAt: new Date() },
    });
  }

  async markAllRead(userId: string) {
    return prisma.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
  }
}

export const notificationService = new NotificationService();
