import { Router } from 'express';
import { getSettings, isRestaurantOpen } from '../services/settingsService.js';
import { sendSuccess } from '../utils/errors.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const settings = await getSettings();
    const { open, nextOpen } = isRestaurantOpen(settings.openingHours);
    sendSuccess(res, {
      settings: {
        restaurantName: settings.restaurantName,
        logo: settings.logo,
        description: settings.description,
        phone: settings.phone,
        email: settings.email,
        address: settings.address,
        acceptOrders: settings.acceptOrders,
        minOrderAmount: settings.minOrderAmount,
        deliveryEnabled: settings.deliveryEnabled,
        deliveryFee: settings.deliveryFee,
        freeDeliveryThreshold: settings.freeDeliveryThreshold,
        estimatedDeliveryMins: settings.estimatedDeliveryMins,
        codEnabled: settings.codEnabled,
        onlinePaymentEnabled: settings.onlinePaymentEnabled,
        taxRate: settings.taxRate,
        isOpen: open,
        nextOpen,
      },
    });
  } catch (e) { next(e); }
});

export default router;
