import prisma from '../utils/prisma.js';

export async function getSettings() {
  let settings = await prisma.restaurantSettings.findUnique({ where: { id: 'default' } });
  if (!settings) {
    settings = await prisma.restaurantSettings.create({ data: { id: 'default' } });
  }
  return settings;
}

export async function updateSettings(data: Partial<{
  restaurantName: string;
  logo: string;
  description: string;
  phone: string;
  email: string;
  address: string;
  openingHours: string;
  acceptOrders: boolean;
  minOrderAmount: number;
  maxOrderAmount: number;
  deliveryEnabled: boolean;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  estimatedDeliveryMins: number;
  taxRate: number;
  codEnabled: boolean;
  onlinePaymentEnabled: boolean;
}>) {
  return prisma.restaurantSettings.upsert({
    where: { id: 'default' },
    update: data,
    create: { id: 'default', ...data },
  });
}

export function isRestaurantOpen(openingHoursJson: string): { open: boolean; nextOpen?: string } {
  try {
    const hours = JSON.parse(openingHoursJson) as Record<string, { open: string; close: string; closed?: boolean }>;
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const now = new Date();
    const day = days[now.getDay()];
    const today = hours[day];

    if (!today || today.closed) {
      return { open: false, nextOpen: 'Check back during opening hours' };
    }

    const [openH, openM] = today.open.split(':').map(Number);
    const [closeH, closeM] = today.close.split(':').map(Number);
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const openMinutes = openH * 60 + openM;
    const closeMinutes = closeH * 60 + closeM;

    if (currentMinutes >= openMinutes && currentMinutes < closeMinutes) {
      return { open: true };
    }
    return { open: false, nextOpen: `Opens at ${today.open}` };
  } catch {
    return { open: true };
  }
}

export async function checkDeliveryAvailable(pincode: string): Promise<boolean> {
  const zones = await prisma.deliveryZone.findMany({ where: { isActive: true } });
  if (zones.length === 0) return true;
  return zones.some((z) => z.pincodes.split(',').map((p) => p.trim()).includes(pincode));
}
