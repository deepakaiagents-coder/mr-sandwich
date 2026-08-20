import prisma from '../utils/prisma.js';
import { AppError } from '../utils/errors.js';

async function getOrCreateCart(userId: string) {
  let cart = await prisma.cart.findUnique({
    where: { userId },
    include: {
      items: {
        include: {
          product: { include: { category: true } },
          customizations: { include: { option: { include: { group: true } } } },
        },
      },
    },
  });

  if (!cart) {
    cart = await prisma.cart.create({
      data: { userId },
      include: {
        items: {
          include: {
            product: { include: { category: true } },
            customizations: { include: { option: { include: { group: true } } } },
          },
        },
      },
    });
  }

  return cart;
}

export async function getCart(userId: string) {
  const cart = await getOrCreateCart(userId);
  const subtotal = cart.items.reduce((sum, item) => {
    const customPrice = item.customizations.reduce((s, c) => s + c.price, 0);
    return sum + (item.unitPrice + customPrice) * item.quantity;
  }, 0);

  return { ...cart, subtotal };
}

export async function addToCart(
  userId: string,
  productId: string,
  quantity: number,
  optionIds: string[] = []
) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: { customizationGroups: { include: { options: true } } },
  });

  if (!product || !product.isAvailable) {
    throw new AppError(400, 'PRODUCT_UNAVAILABLE', 'This product is currently unavailable');
  }

  for (const group of product.customizationGroups) {
    if (group.required) {
      const selected = optionIds.filter((oid) =>
        group.options.some((o) => o.id === oid)
      );
      if (selected.length < group.minSelections) {
        throw new AppError(400, 'CUSTOMIZATION_REQUIRED', `Please select ${group.name}`);
      }
    }
  }

  const options = await prisma.customizationOption.findMany({
    where: { id: { in: optionIds }, isAvailable: true },
  });

  const cart = await getOrCreateCart(userId);

  const cartItem = await prisma.cartItem.create({
    data: {
      cartId: cart.id,
      productId,
      quantity,
      unitPrice: product.basePrice,
      customizations: {
        create: options.map((o) => ({ optionId: o.id, price: o.additionalPrice })),
      },
    },
    include: {
      product: true,
      customizations: { include: { option: { include: { group: true } } } },
    },
  });

  return cartItem;
}

export async function updateCartItem(userId: string, itemId: string, quantity: number) {
  const cart = await getOrCreateCart(userId);
  const item = cart.items.find((i) => i.id === itemId);
  if (!item) throw new AppError(404, 'NOT_FOUND', 'Cart item not found');

  if (quantity <= 0) {
    await prisma.cartItem.delete({ where: { id: itemId } });
    return { deleted: true };
  }

  return prisma.cartItem.update({
    where: { id: itemId },
    data: { quantity },
    include: {
      product: true,
      customizations: { include: { option: { include: { group: true } } } },
    },
  });
}

export async function removeCartItem(userId: string, itemId: string) {
  const cart = await getOrCreateCart(userId);
  const item = cart.items.find((i) => i.id === itemId);
  if (!item) throw new AppError(404, 'NOT_FOUND', 'Cart item not found');

  await prisma.cartItem.delete({ where: { id: itemId } });
  return { deleted: true };
}

export async function clearCart(userId: string) {
  const cart = await getOrCreateCart(userId);
  await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  return { cleared: true };
}
