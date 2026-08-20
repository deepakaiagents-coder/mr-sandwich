import { PrismaClient, Role, CouponType } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const openingHours = JSON.stringify({
  monday: { open: '10:00', close: '22:00' },
  tuesday: { open: '10:00', close: '22:00' },
  wednesday: { open: '10:00', close: '22:00' },
  thursday: { open: '10:00', close: '22:00' },
  friday: { open: '10:00', close: '23:00' },
  saturday: { open: '10:00', close: '23:00' },
  sunday: { open: '11:00', close: '22:00' },
});

const categories = [
  { name: 'Sandwiches', icon: '🥪', description: 'Fresh handcrafted sandwiches', sortOrder: 1 },
  { name: 'Burgers', icon: '🍔', description: 'Juicy gourmet burgers', sortOrder: 2 },
  { name: 'Wraps', icon: '🌯', description: 'Flavourful wraps & rolls', sortOrder: 3 },
  { name: 'Fries & Snacks', icon: '🍟', description: 'Crispy sides & snacks', sortOrder: 4 },
  { name: 'Combos', icon: '🍱', description: 'Value meal combos', sortOrder: 5 },
  { name: 'Beverages', icon: '🥤', description: 'Refreshing drinks', sortOrder: 6 },
  { name: 'Desserts', icon: '🍰', description: 'Sweet treats', sortOrder: 7 },
  { name: 'Special Offers', icon: '⭐', description: 'Limited time deals', sortOrder: 8 },
];

const products = [
  { name: 'Classic Paneer Sandwich', slug: 'classic-paneer-sandwich', cat: 'Sandwiches', price: 149, veg: true, bestseller: true, desc: 'Fresh grilled paneer with crisp vegetables and signature sauce.', ingredients: 'Paneer, lettuce, tomato, onion, mayo' },
  { name: 'Paneer Tikka Sandwich', slug: 'paneer-tikka-sandwich', cat: 'Sandwiches', price: 179, veg: true, bestseller: true, desc: 'Smoky paneer tikka with mint chutney and fresh veggies.', ingredients: 'Paneer tikka, mint chutney, capsicum, onion' },
  { name: 'Veg Club Sandwich', slug: 'veg-club-sandwich', cat: 'Sandwiches', price: 169, veg: true, desc: 'Triple-decker with cheese, veggies and special sauce.', ingredients: 'Cheese, cucumber, tomato, lettuce' },
  { name: 'Grilled Cheese Sandwich', slug: 'grilled-cheese-sandwich', cat: 'Sandwiches', price: 129, veg: true, bestseller: true, desc: 'Golden grilled cheese with herbs and butter.', ingredients: 'Cheddar cheese, butter, herbs' },
  { name: 'Chicken Tikka Sandwich', slug: 'chicken-tikka-sandwich', cat: 'Sandwiches', price: 199, veg: false, spicy: true, desc: 'Tender chicken tikka with spicy mayo.', ingredients: 'Chicken tikka, mayo, onion, capsicum' },
  { name: 'BBQ Chicken Sandwich', slug: 'bbq-chicken-sandwich', cat: 'Sandwiches', price: 219, veg: false, desc: 'Smoky BBQ chicken with coleslaw.', ingredients: 'BBQ chicken, coleslaw, onion rings' },
  { name: 'Tuna Melt Sandwich', slug: 'tuna-melt-sandwich', cat: 'Sandwiches', price: 189, veg: false, desc: 'Creamy tuna with melted cheese.', ingredients: 'Tuna, cheese, celery, mayo' },
  { name: 'Mushroom Swiss Sandwich', slug: 'mushroom-swiss-sandwich', cat: 'Sandwiches', price: 159, veg: true, isNew: true, desc: 'Sautéed mushrooms with Swiss cheese.', ingredients: 'Mushrooms, Swiss cheese, garlic butter' },
  { name: 'Classic Veg Burger', slug: 'classic-veg-burger', cat: 'Burgers', price: 149, veg: true, bestseller: true, desc: 'Crispy veg patty with fresh toppings.', ingredients: 'Veg patty, lettuce, tomato, cheese' },
  { name: 'Paneer Burger', slug: 'paneer-burger', cat: 'Burgers', price: 169, veg: true, desc: 'Grilled paneer patty with tandoori sauce.', ingredients: 'Paneer patty, tandoori sauce, onion' },
  { name: 'Chicken Burger', slug: 'chicken-burger', cat: 'Burgers', price: 199, veg: false, bestseller: true, desc: 'Juicy chicken patty with special sauce.', ingredients: 'Chicken patty, cheese, lettuce, mayo' },
  { name: 'Double Cheese Burger', slug: 'double-cheese-burger', cat: 'Burgers', price: 229, veg: false, desc: 'Double patty with double cheese.', ingredients: 'Beef patty, cheddar, pickles' },
  { name: 'Spicy Chicken Burger', slug: 'spicy-chicken-burger', cat: 'Burgers', price: 219, veg: false, spicy: true, desc: 'Fiery chicken with jalapeños.', ingredients: 'Spicy chicken, jalapeños, hot sauce' },
  { name: 'Veg Wrap', slug: 'veg-wrap', cat: 'Wraps', price: 139, veg: true, desc: 'Fresh vegetables in soft tortilla.', ingredients: 'Tortilla, veggies, hummus' },
  { name: 'Paneer Tikka Wrap', slug: 'paneer-tikka-wrap', cat: 'Wraps', price: 169, veg: true, bestseller: true, desc: 'Paneer tikka wrapped in soft roti.', ingredients: 'Paneer tikka, roti, mint chutney' },
  { name: 'Chicken Shawarma Wrap', slug: 'chicken-shawarma-wrap', cat: 'Wraps', price: 199, veg: false, desc: 'Authentic shawarma with garlic sauce.', ingredients: 'Chicken shawarma, garlic sauce, pickles' },
  { name: 'Falafel Wrap', slug: 'falafel-wrap', cat: 'Wraps', price: 149, veg: true, isNew: true, desc: 'Crispy falafel with tahini dressing.', ingredients: 'Falafel, tahini, salad' },
  { name: 'Classic Fries', slug: 'classic-fries', cat: 'Fries & Snacks', price: 99, veg: true, bestseller: true, desc: 'Crispy golden fries with salt.', ingredients: 'Potato, salt, oil' },
  { name: 'Peri Peri Fries', slug: 'peri-peri-fries', cat: 'Fries & Snacks', price: 129, veg: true, spicy: true, desc: 'Spicy peri peri seasoned fries.', ingredients: 'Potato, peri peri seasoning' },
  { name: 'Cheese Fries', slug: 'cheese-fries', cat: 'Fries & Snacks', price: 149, veg: true, desc: 'Fries loaded with melted cheese.', ingredients: 'Fries, cheese sauce' },
  { name: 'Onion Rings', slug: 'onion-rings', cat: 'Fries & Snacks', price: 119, veg: true, desc: 'Crispy battered onion rings.', ingredients: 'Onion, batter' },
  { name: 'Garlic Bread', slug: 'garlic-bread', cat: 'Fries & Snacks', price: 89, veg: true, desc: 'Toasted bread with garlic butter.', ingredients: 'Bread, garlic butter, herbs' },
  { name: 'Sandwich Combo', slug: 'sandwich-combo', cat: 'Combos', price: 249, veg: true, bestseller: true, desc: 'Sandwich + Fries + Beverage.', ingredients: 'Sandwich, fries, drink' },
  { name: 'Burger Combo', slug: 'burger-combo', cat: 'Combos', price: 299, veg: false, desc: 'Burger + Fries + Beverage.', ingredients: 'Burger, fries, drink' },
  { name: 'Family Feast', slug: 'family-feast', cat: 'Combos', price: 599, veg: false, desc: '4 sandwiches + 2 fries + 4 drinks.', ingredients: 'Mixed items' },
  { name: 'Fresh Lime Soda', slug: 'fresh-lime-soda', cat: 'Beverages', price: 59, veg: true, desc: 'Refreshing lime soda.', ingredients: 'Lime, soda, sugar' },
  { name: 'Cold Coffee', slug: 'cold-coffee', cat: 'Beverages', price: 99, veg: true, bestseller: true, desc: 'Chilled coffee with ice cream.', ingredients: 'Coffee, milk, ice cream' },
  { name: 'Mango Shake', slug: 'mango-shake', cat: 'Beverages', price: 89, veg: true, desc: 'Thick mango milkshake.', ingredients: 'Mango, milk, sugar' },
  { name: 'Iced Tea', slug: 'iced-tea', cat: 'Beverages', price: 69, veg: true, desc: 'Chilled lemon iced tea.', ingredients: 'Tea, lemon, ice' },
  { name: 'Chocolate Brownie', slug: 'chocolate-brownie', cat: 'Desserts', price: 99, veg: true, desc: 'Warm fudgy chocolate brownie.', ingredients: 'Chocolate, flour, butter' },
  { name: 'Ice Cream Sundae', slug: 'ice-cream-sundae', cat: 'Desserts', price: 129, veg: true, isNew: true, desc: 'Vanilla ice cream with toppings.', ingredients: 'Ice cream, chocolate sauce, nuts' },
  { name: 'Cheesecake Slice', slug: 'cheesecake-slice', cat: 'Desserts', price: 149, veg: true, desc: 'Creamy New York cheesecake.', ingredients: 'Cream cheese, graham cracker' },
  { name: 'Mega Deal Sandwich', slug: 'mega-deal-sandwich', cat: 'Special Offers', price: 199, veg: true, desc: 'Any 2 sandwiches at special price.', ingredients: 'Choice of sandwiches' },
  { name: 'Student Special', slug: 'student-special', cat: 'Special Offers', price: 149, veg: true, desc: 'Sandwich + Fries at student price.', ingredients: 'Sandwich, fries' },
];

async function main() {
  console.log('🍔 Seeding Mr. Sandwich database...');

  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.orderItemCustomization.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItemCustomization.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.favorite.deleteMany();
  await prisma.customizationOption.deleteMany();
  await prisma.customizationGroup.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.address.deleteMany();
  await prisma.passwordReset.deleteMany();
  await prisma.user.deleteMany();
  await prisma.deliveryZone.deleteMany();
  await prisma.restaurantSettings.deleteMany();

  const passwordHash = await bcrypt.hash('password123', 12);

  const admin = await prisma.user.create({
    data: { name: 'Admin User', email: 'admin@mrsandwich.com', phone: '9876543210', passwordHash, role: Role.ADMIN },
  });

  const customer = await prisma.user.create({
    data: { name: 'Rahul Sharma', email: 'customer@test.com', phone: '9123456789', passwordHash, role: Role.CUSTOMER },
  });

  const staff = await prisma.user.create({
    data: { name: 'Kitchen Staff', email: 'staff@mrsandwich.com', phone: '9876543211', passwordHash, role: Role.STAFF },
  });

  await prisma.cart.create({ data: { userId: customer.id } });

  await prisma.address.create({
    data: {
      userId: customer.id, name: 'Rahul Sharma', phone: '9123456789',
      house: '42', street: 'MG Road', area: 'Koramangala', city: 'Bangalore',
      state: 'Karnataka', pincode: '560034', type: 'HOME', isDefault: true,
    },
  });

  await prisma.restaurantSettings.create({
    data: {
      id: 'default',
      restaurantName: 'Mr. Sandwich',
      description: 'Fresh ingredients, delicious flavours and fast delivery — all in one place.',
      phone: '+91 9876543210',
      email: 'hello@mrsandwich.com',
      address: '42 Food Street, Koramangala, Bangalore 560034',
      openingHours,
      acceptOrders: true,
      minOrderAmount: 99,
      deliveryFee: 40,
      freeDeliveryThreshold: 399,
      estimatedDeliveryMins: 35,
      taxRate: 5,
      codEnabled: true,
      onlinePaymentEnabled: true,
    },
  });

  await prisma.deliveryZone.create({
    data: { name: 'Bangalore Central', pincodes: '560001,560034,560038,560095,560100,560102' },
  });

  const catMap: Record<string, string> = {};
  for (const cat of categories) {
    const created = await prisma.category.create({ data: cat });
    catMap[cat.name] = created.id;
  }

  for (const p of products) {
    const product = await prisma.product.create({
      data: {
        categoryId: catMap[p.cat],
        name: p.name,
        slug: p.slug,
        description: p.desc,
        basePrice: p.price,
        ingredients: p.ingredients,
        isVegetarian: p.veg,
        isSpicy: p.spicy || false,
        isBestseller: p.bestseller || false,
        isNew: p.isNew || false,
        isAvailable: true,
        rating: 4 + Math.random(),
        image: `https://images.unsplash.com/photo-${1500000000000 + Math.floor(Math.random() * 99999999)}?w=400&h=300&fit=crop`,
      },
    });

    if (['Sandwiches', 'Burgers', 'Wraps'].includes(p.cat)) {
      const breadGroup = await prisma.customizationGroup.create({
        data: { productId: product.id, name: 'Bread', required: true, minSelections: 1, maxSelections: 1, sortOrder: 1,
          options: { create: [
            { name: 'White', additionalPrice: 0, sortOrder: 1 },
            { name: 'Brown', additionalPrice: 10, sortOrder: 2 },
            { name: 'Multigrain', additionalPrice: 15, sortOrder: 3 },
          ]},
        },
      });

      await prisma.customizationGroup.create({
        data: { productId: product.id, name: 'Size', required: true, minSelections: 1, maxSelections: 1, sortOrder: 2,
          options: { create: [
            { name: 'Regular', additionalPrice: 0, sortOrder: 1 },
            { name: 'Large', additionalPrice: 30, sortOrder: 2 },
          ]},
        },
      });

      await prisma.customizationGroup.create({
        data: { productId: product.id, name: 'Add-ons', required: false, minSelections: 0, maxSelections: 5, sortOrder: 3,
          options: { create: [
            { name: 'Extra Cheese', additionalPrice: 30, sortOrder: 1 },
            { name: 'Extra Paneer', additionalPrice: 40, sortOrder: 2 },
            { name: 'Extra Vegetables', additionalPrice: 20, sortOrder: 3 },
            { name: 'Extra Sauce', additionalPrice: 15, sortOrder: 4 },
            { name: 'Jalapeños', additionalPrice: 25, sortOrder: 5 },
          ]},
        },
      });

      await prisma.customizationGroup.create({
        data: { productId: product.id, name: 'Sauces', required: false, minSelections: 0, maxSelections: 3, sortOrder: 4,
          options: { create: [
            { name: 'Mayo', additionalPrice: 0, sortOrder: 1 },
            { name: 'Mint Sauce', additionalPrice: 10, sortOrder: 2 },
            { name: 'Garlic Sauce', additionalPrice: 10, sortOrder: 3 },
            { name: 'Spicy Sauce', additionalPrice: 10, sortOrder: 4 },
          ]},
        },
      });
    }
  }

  await prisma.coupon.createMany({
    data: [
      { code: 'WELCOME50', type: CouponType.PERCENTAGE, value: 50, minimumOrder: 199, maximumDiscount: 100, isFirstOrder: true, isActive: true },
      { code: 'FLAT50', type: CouponType.FIXED, value: 50, minimumOrder: 299, isActive: true },
      { code: 'SAVE20', type: CouponType.PERCENTAGE, value: 20, minimumOrder: 249, maximumDiscount: 80, isActive: true },
      { code: 'FREESHIP', type: CouponType.FIXED, value: 40, minimumOrder: 199, isActive: true, usageLimit: 100 },
      { code: 'MEGA100', type: CouponType.FIXED, value: 100, minimumOrder: 499, isActive: true, usageLimit: 50 },
    ],
  });

  console.log('✅ Seed complete!');
  console.log('Admin: admin@mrsandwich.com / password123');
  console.log('Customer: customer@test.com / password123');
  console.log('Staff: staff@mrsandwich.com / password123');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
