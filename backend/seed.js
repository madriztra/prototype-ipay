// Isi database dengan data contoh: npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const { Ingredient, Menu, Order } = require('./models');

const ingredientsData = [
  { name: 'Biji Kopi Arabica', unit: 'gram', stock: 2000, minStock: 500 },
  { name: 'Susu Full Cream', unit: 'ml', stock: 1200, minStock: 800 },
  { name: 'Gula Aren', unit: 'ml', stock: 900, minStock: 300 },
  { name: 'Sirup Caramel', unit: 'ml', stock: 180, minStock: 200 },
  { name: 'Bubuk Matcha', unit: 'gram', stock: 400, minStock: 100 },
  { name: 'Bubuk Cokelat', unit: 'gram', stock: 600, minStock: 150 },
  { name: 'Es Batu', unit: 'gram', stock: 8000, minStock: 2000 },
  { name: 'Croissant Frozen', unit: 'pcs', stock: 24, minStock: 10 },
  { name: 'Roti Tawar', unit: 'pcs', stock: 30, minStock: 10 },
  { name: 'Keju Cheddar', unit: 'gram', stock: 700, minStock: 200 },
];

// [nama menu, kategori, harga, [[nama bahan, takaran], ...]]
const menusData = [
  ['Espresso', 'Coffee', 18000, [['Biji Kopi Arabica', 18]]],
  ['Americano', 'Coffee', 22000, [['Biji Kopi Arabica', 18], ['Es Batu', 150]]],
  ['Cappuccino', 'Coffee', 28000, [['Biji Kopi Arabica', 18], ['Susu Full Cream', 150]]],
  ['Kopi Susu Gula Aren', 'Coffee', 25000, [['Biji Kopi Arabica', 18], ['Susu Full Cream', 120], ['Gula Aren', 30], ['Es Batu', 150]]],
  ['Caramel Latte', 'Coffee', 32000, [['Biji Kopi Arabica', 18], ['Susu Full Cream', 180], ['Sirup Caramel', 20]]],
  ['Matcha Latte', 'Non-Coffee', 30000, [['Bubuk Matcha', 15], ['Susu Full Cream', 200], ['Es Batu', 150]]],
  ['Chocolate', 'Non-Coffee', 27000, [['Bubuk Cokelat', 25], ['Susu Full Cream', 200]]],
  ['Butter Croissant', 'Food', 24000, [['Croissant Frozen', 1]]],
  ['Cheese Toast', 'Food', 26000, [['Roti Tawar', 2], ['Keju Cheddar', 40]]],
];

function randomOrders(menus) {
  const orders = [];
  const now = new Date();

  for (let day = 6; day >= 0; day--) {
    const count = day === 0 ? 4 : 8 + Math.floor(Math.random() * 10);

    for (let n = 0; n < count; n++) {
      const date = new Date(now);
      date.setDate(now.getDate() - day);
      date.setHours(8 + Math.floor(Math.random() * 12), Math.floor(Math.random() * 60));
      if (date > now) date.setTime(now.getTime() - Math.random() * 3600000);

      const picked = [...menus].sort(() => Math.random() - 0.5).slice(0, 1 + Math.floor(Math.random() * 3));
      const items = picked.map((m) => {
        const quantity = 1 + Math.floor(Math.random() * 2);
        return { menu: m._id, name: m.name, price: m.price, quantity, subtotal: m.price * quantity };
      });

      const ymd = date.toLocaleDateString('sv-SE').replace(/-/g, '');
      orders.push({
        orderNumber: `ORD-${ymd}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        items,
        total: items.reduce((s, i) => s + i.subtotal, 0),
        paymentMethod: Math.random() < 0.6 ? 'cash' : 'ipaymu',
        status: 'paid',
        paidAt: date,
        createdAt: date,
        updatedAt: date,
      });
    }
  }
  return orders;
}

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Menghapus data lama...');
  await Promise.all([Ingredient.deleteMany(), Menu.deleteMany(), Order.deleteMany()]);

  const ingredients = await Ingredient.insertMany(ingredientsData);
  const idByName = Object.fromEntries(ingredients.map((i) => [i.name, i._id]));

  const menus = await Menu.insertMany(
    menusData.map(([name, category, price, recipe]) => ({
      name,
      category,
      price,
      recipe: recipe.map(([ing, quantity]) => ({ ingredient: idByName[ing], quantity })),
    }))
  );

  const orders = await Order.insertMany(randomOrders(menus), { timestamps: false });

  console.log(`Selesai: ${ingredients.length} bahan, ${menus.length} menu, ${orders.length} order`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
