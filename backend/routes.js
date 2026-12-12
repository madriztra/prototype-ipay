const express = require('express');
const mongoose = require('mongoose');
const { Ingredient, Menu, Order, StockMovement } = require('./models');
const ipaymu = require('./ipaymu');

const router = express.Router();
const RECIPE_FIELDS = 'name unit stock minStock';
const SERVER_URL = process.env.SERVER_URL || `http://localhost:${process.env.PORT || 5000}`;
// iPaymu hanya menerima notifyUrl publik. Saat development (localhost) dipakai URL pengganti,
// status pembayaran tetap didapat dari pengecekan berkala ke API iPaymu.
const isLocal = (url) => /localhost|127\.0\.0\.1/.test(url);
const NOTIFY_URL =
  process.env.IPAYMU_NOTIFY_URL ||
  (isLocal(SERVER_URL) ? 'https://madriztra.my.id/api/payments/ipaymu/notify' : `${SERVER_URL}/api/payments/ipaymu/notify`);

/* ---------- Bahan Baku ---------- */

router.get('/ingredients', async (req, res) => {
  const ingredients = await Ingredient.find().sort({ name: 1 });
  res.json(ingredients);
});

router.post('/ingredients', async (req, res) => {
  const { name, unit, stock, minStock } = req.body;
  const ingredient = await Ingredient.create({ name, unit, stock, minStock });
  if (ingredient.stock > 0) {
    await StockMovement.create({
      ingredient: ingredient._id,
      type: 'restock',
      quantity: ingredient.stock,
      stockAfter: ingredient.stock,
      note: 'Stok awal',
      user: req.user.name,
    });
  }
  res.status(201).json(ingredient);
});

router.put('/ingredients/:id', async (req, res) => {
  const { name, unit, stock, minStock } = req.body;
  const before = await Ingredient.findById(req.params.id);
  if (!before) return res.status(404).json({ message: 'Bahan tidak ditemukan' });

  const ingredient = await Ingredient.findByIdAndUpdate(
    req.params.id,
    { name, unit, stock, minStock },
    { new: true, runValidators: true }
  );

  // stok diubah manual lewat form edit -> catat sebagai penyesuaian
  const delta = ingredient.stock - before.stock;
  if (delta !== 0) {
    await StockMovement.create({
      ingredient: ingredient._id,
      type: 'adjustment',
      quantity: delta,
      stockAfter: ingredient.stock,
      note: 'Penyesuaian stok manual',
      user: req.user.name,
    });
  }
  res.json(ingredient);
});

// tambah stok (barang datang dari supplier)
router.post('/ingredients/:id/restock', async (req, res) => {
  const quantity = Number(req.body.quantity);
  if (!(quantity > 0)) return res.status(400).json({ message: 'Jumlah restock harus lebih dari 0' });

  const ingredient = await Ingredient.findByIdAndUpdate(req.params.id, { $inc: { stock: quantity } }, { new: true });
  if (!ingredient) return res.status(404).json({ message: 'Bahan tidak ditemukan' });

  await StockMovement.create({
    ingredient: ingredient._id,
    type: 'restock',
    quantity,
    stockAfter: ingredient.stock,
    note: req.body.note?.trim() || 'Restock',
    user: req.user.name,
  });
  res.json(ingredient);
});

// riwayat pergerakan stok
router.get('/stock-movements', async (req, res) => {
  const { ingredient, type } = req.query;
  const filter = {};
  if (ingredient && mongoose.isValidObjectId(ingredient)) filter.ingredient = ingredient;
  if (['order', 'restock', 'adjustment'].includes(type)) filter.type = type;

  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const movements = await StockMovement.find(filter)
    .populate('ingredient', 'name unit')
    .sort({ createdAt: -1 })
    .limit(limit);
  res.json(movements);
});

router.delete('/ingredients/:id', async (req, res) => {
  const usedBy = await Menu.find({ 'recipe.ingredient': req.params.id }).select('name');
  if (usedBy.length) {
    return res.status(400).json({
      message: `Bahan masih dipakai di menu: ${usedBy.map((m) => m.name).join(', ')}`,
    });
  }
  const ingredient = await Ingredient.findByIdAndDelete(req.params.id);
  if (!ingredient) return res.status(404).json({ message: 'Bahan tidak ditemukan' });
  res.json({ message: 'Bahan berhasil dihapus' });
});

/* ---------- Menu ---------- */

router.get('/menus', async (req, res) => {
  const filter = req.query.active === 'true' ? { isActive: true } : {};
  const menus = await Menu.find(filter)
    .populate('recipe.ingredient', RECIPE_FIELDS)
    .sort({ category: 1, name: 1 });
  res.json(menus);
});

router.post('/menus', async (req, res) => {
  const { name, category, price, recipe, isActive } = req.body;
  const menu = await Menu.create({ name, category, price, recipe, isActive });
  await menu.populate('recipe.ingredient', RECIPE_FIELDS);
  res.status(201).json(menu);
});

router.put('/menus/:id', async (req, res) => {
  const { name, category, price, recipe, isActive } = req.body;
  const menu = await Menu.findByIdAndUpdate(
    req.params.id,
    { name, category, price, recipe, isActive },
    { new: true, runValidators: true }
  ).populate('recipe.ingredient', RECIPE_FIELDS);
  if (!menu) return res.status(404).json({ message: 'Menu tidak ditemukan' });
  res.json(menu);
});

router.delete('/menus/:id', async (req, res) => {
  const menu = await Menu.findByIdAndDelete(req.params.id);
  if (!menu) return res.status(404).json({ message: 'Menu tidak ditemukan' });
  res.json({ message: 'Menu berhasil dihapus' });
});

/* ---------- Order ---------- */

// riwayat transaksi: filter status, metode, tanggal, nomor order + paginasi
router.get('/orders', async (req, res) => {
  const { status, method, from, to, search } = req.query;
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Number(req.query.limit) || 10, 50);

  const filter = {};
  if (['pending', 'paid', 'failed'].includes(status)) filter.status = status;
  if (['cash', 'ipaymu'].includes(method)) filter.paymentMethod = method;
  if (search) filter.orderNumber = { $regex: search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(`${from}T00:00:00+07:00`);
    if (to) filter.createdAt.$lte = new Date(`${to}T23:59:59.999+07:00`);
  }

  const [orders, total, summary] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Order.countDocuments(filter),
    Order.aggregate([
      { $match: { ...filter, status: 'paid' } },
      { $group: { _id: null, revenue: { $sum: '$total' }, count: { $sum: 1 } } },
    ]),
  ]);

  res.json({
    data: orders,
    page,
    pages: Math.max(Math.ceil(total / limit), 1),
    total,
    summary: { revenue: summary[0]?.revenue || 0, paidCount: summary[0]?.count || 0 },
  });
});

/**
 * Checkout. Body: { items: [{ menuId, quantity }], paymentMethod: 'cash' | 'ipaymu' }
 * - cash   : stok langsung dikurangi, order langsung lunas
 * - ipaymu : order dibuat pending, stok baru dikurangi setelah pembayaran berhasil
 */
router.post('/orders', async (req, res) => {
  const { items, paymentMethod = 'cash', cashReceived } = req.body;

  if (!['cash', 'ipaymu'].includes(paymentMethod)) {
    return res.status(400).json({ message: 'Metode pembayaran tidak valid' });
  }

  const { orderItems, stockUsage, total } = await prepareOrder(items);
  const data = {
    orderNumber: makeOrderNumber(),
    items: orderItems,
    stockUsage,
    total,
    paymentMethod,
    cashier: { id: req.user._id, name: req.user.name },
  };

  if (paymentMethod === 'cash') {
    const received = Number(cashReceived) || total;
    if (received < total) return res.status(400).json({ message: 'Uang yang diterima kurang dari total' });

    let order;
    await mongoose.connection.transaction(async (session) => {
      [order] = await Order.create(
        [{ ...data, status: 'paid', paidAt: new Date(), cashReceived: received, change: received - total }],
        { session }
      );
      await deductStock(order, session);
    });
    return res.status(201).json({ order });
  }

  // non-tunai: order dibuat pending, pelanggan memilih channel di halaman pembayaran
  const order = await Order.create(data);
  res.status(201).json({ order });
});

const CHANNELS = {
  qris: ['mpm'],
  va: ['bca', 'bni', 'bri', 'mandiri', 'bsi', 'permata', 'cimb'],
  cstore: ['alfamart', 'indomaret'],
};

/**
 * Buat transaksi di iPaymu (Direct Payment).
 * Body: { method: 'qris' | 'va' | 'cstore', channel: 'mpm' | 'bca' | ... }
 */
router.post('/orders/:id/pay', async (req, res) => {
  const { method, channel } = req.body;
  if (!CHANNELS[method]?.includes(channel)) {
    return res.status(400).json({ message: 'Metode pembayaran tidak valid' });
  }

  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: 'Order tidak ditemukan' });
  if (order.status !== 'pending') {
    return res.status(400).json({ message: 'Order ini sudah tidak menunggu pembayaran' });
  }

  // referenceId dibuat unik per percobaan, karena pelanggan bisa ganti metode
  const attempts = (order.payment?.attempts || 0) + 1;
  const referenceId = `${order.orderNumber}-${attempts}`;

  const data = await ipaymu.createDirectPayment(order, {
    method,
    channel,
    referenceId,
    notifyUrl: NOTIFY_URL,
  });

  order.payment = {
    referenceId,
    attempts,
    transactionId: String(data.TransactionId),
    method,
    channel,
    paymentName: data.PaymentName,
    paymentNo: data.PaymentNo,
    qrString: data.QrString || (method === 'qris' ? data.PaymentNo : undefined),
    qrImage: data.QrImage,
    total: data.Total || order.total,
    fee: data.Fee || 0,
    expired: data.Expired,
    state: 'waiting',
  };
  await order.save();

  res.json({ ...order.toJSON(), sandbox: ipaymu.isSandbox });
});

// ambil order + sinkronkan status pembayaran ke iPaymu (dipanggil berkala oleh halaman pembayaran)
router.get('/orders/:id/payment', async (req, res) => {
  let order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: 'Order tidak ditemukan' });

  let syncError;
  if (order.status === 'pending' && order.payment?.transactionId) {
    try {
      await syncPayment(order);
      order = await Order.findById(order._id);
    } catch (err) {
      console.error('Gagal cek status iPaymu:', err.message);
      syncError = err.message;
    }
  }

  res.json({ ...order.toJSON(), sandbox: ipaymu.isSandbox, syncError });
});

// khusus mode sandbox: simulasi pembayaran berhasil langsung dari aplikasi,
// karena iPaymu tidak menyediakan API simulasi. Tidak aktif di production.
router.post('/orders/:id/simulate-payment', async (req, res) => {
  if (!ipaymu.isSandbox) return res.status(403).json({ message: 'Simulasi hanya tersedia di mode sandbox' });

  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: 'Order tidak ditemukan' });
  if (order.status !== 'pending' || !order.payment?.transactionId) {
    return res.status(400).json({ message: 'Order ini tidak sedang menunggu pembayaran' });
  }

  await markPaid(order._id);
  const updated = await Order.findById(order._id);
  res.json({ ...updated.toJSON(), sandbox: true });
});

// callback dari server iPaymu. Data callback tidak langsung dipercaya,
// status dicek ulang ke API iPaymu
router.post('/payments/ipaymu/notify', async (req, res) => {
  const { reference_id, trx_id, status } = req.body;
  console.log('Callback iPaymu:', { reference_id, trx_id, status });

  try {
    const order = await Order.findOne({ 'payment.referenceId': reference_id });
    if (order && order.status === 'pending') await syncPayment(order);
  } catch (err) {
    console.error('Gagal memproses callback:', err.message);
    return res.status(500).json({ received: false }); // iPaymu akan mengirim ulang
  }

  res.json({ received: true });
});

/* ---------- Helper order ---------- */

// validasi item, hitung total & kebutuhan bahan dari resep, lalu cek stok
async function prepareOrder(items) {
  const fail = (message, status = 400) => Object.assign(new Error(message), { status });

  if (!Array.isArray(items) || items.length === 0) throw fail('Keranjang masih kosong');
  const invalid = items.some(
    (i) => !mongoose.isValidObjectId(i.menuId) || !Number.isInteger(i.quantity) || i.quantity < 1
  );
  if (invalid) throw fail('Data order tidak valid');

  const menus = await Menu.find({ _id: { $in: items.map((i) => i.menuId) }, isActive: true });
  const menuById = new Map(menus.map((m) => [m.id, m]));

  const needs = new Map(); // ingredientId -> total takaran
  const orderItems = [];

  for (const { menuId, quantity } of items) {
    const menu = menuById.get(menuId);
    if (!menu) throw fail('Menu tidak ditemukan atau nonaktif', 404);

    menu.recipe.forEach((r) => {
      const key = r.ingredient.toString();
      needs.set(key, (needs.get(key) || 0) + r.quantity * quantity);
    });

    orderItems.push({
      menu: menu._id,
      name: menu.name,
      price: menu.price,
      quantity,
      subtotal: menu.price * quantity,
    });
  }

  const ingredients = await Ingredient.find({ _id: { $in: [...needs.keys()] } });
  if (ingredients.length !== needs.size) throw fail('Ada bahan di resep yang sudah dihapus');

  const shortages = ingredients
    .filter((ing) => ing.stock < needs.get(ing.id))
    .map((ing) => `${ing.name} (butuh ${needs.get(ing.id)} ${ing.unit}, sisa ${ing.stock})`);
  if (shortages.length) throw fail(`Stok tidak cukup: ${shortages.join(', ')}`);

  return {
    orderItems,
    stockUsage: [...needs].map(([ingredient, quantity]) => ({ ingredient, quantity })),
    total: orderItems.reduce((sum, i) => sum + i.subtotal, 0),
  };
}

// kurangi stok sesuai resep, lalu catat ke riwayat stok
async function deductStock(order, session) {
  const ops = order.stockUsage.map(({ ingredient, quantity }) => ({
    updateOne: {
      filter: { _id: ingredient, stock: { $gte: quantity } }, // jaga stok tidak minus
      update: { $inc: { stock: -quantity } },
    },
  }));

  const result = await Ingredient.bulkWrite(ops, { session });
  if (result.modifiedCount !== ops.length) {
    throw Object.assign(new Error('Stok tidak cukup saat memproses order'), { status: 409 });
  }

  const ids = order.stockUsage.map((u) => u.ingredient);
  const updated = await Ingredient.find({ _id: { $in: ids } }).session(session);
  const stockById = new Map(updated.map((i) => [i.id, i.stock]));

  await StockMovement.insertMany(
    order.stockUsage.map(({ ingredient, quantity }) => ({
      ingredient,
      type: 'order',
      quantity: -quantity,
      stockAfter: stockById.get(ingredient.toString()),
      order: order._id,
      orderNumber: order.orderNumber,
      user: order.cashier?.name || 'Sistem',
    })),
    { session }
  );
}

// tandai lunas + kurangi stok. Transaction + filter status 'pending' supaya stok
// tidak terpotong dua kali walaupun callback dan pengecekan berkala masuk bersamaan
async function markPaid(orderId) {
  await mongoose.connection.transaction(async (session) => {
    const updated = await Order.findOneAndUpdate(
      { _id: orderId, status: 'pending' },
      { status: 'paid', paidAt: new Date() },
      { session, new: true }
    );
    if (updated) await deductStock(updated, session);
  });
}

// ambil status terbaru dari iPaymu lalu update order
async function syncPayment(order) {
  const trx = await ipaymu.checkTransaction(order.payment.transactionId);
  const status = ipaymu.mapStatus(trx.Status);

  if (status === 'paid') {
    await markPaid(order._id);
  } else if (status === 'failed') {
    // transaksi expired/gagal: order tetap pending supaya pelanggan bisa pilih metode lain
    await Order.updateOne({ _id: order._id }, { 'payment.state': 'failed' });
  }
}

/* ---------- Dashboard ---------- */

router.get('/dashboard', async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekAgo = new Date(today);
  weekAgo.setDate(weekAgo.getDate() - 6);

  const [summary, topMenus, daily, lowStock, activeMenus, recentOrders] = await Promise.all([
    Order.aggregate([
      { $match: { status: 'paid', createdAt: { $gte: today } } },
      { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
    ]),
    Order.aggregate([
      { $match: { status: 'paid', createdAt: { $gte: today } } },
      { $unwind: '$items' },
      { $group: { _id: '$items.name', sold: { $sum: '$items.quantity' }, revenue: { $sum: '$items.subtotal' } } },
      { $sort: { sold: -1 } },
      { $limit: 5 },
    ]),
    Order.aggregate([
      { $match: { status: 'paid', createdAt: { $gte: weekAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Asia/Jakarta' } },
          revenue: { $sum: '$total' },
        },
      },
    ]),
    Ingredient.find({ $expr: { $lte: ['$stock', '$minStock'] } }).sort({ stock: 1 }),
    Menu.countDocuments({ isActive: true }),
    Order.find({ status: 'paid' }).sort({ createdAt: -1 }).limit(5),
  ]);

  // isi hari yang kosong dengan 0 supaya grafik selalu 7 hari
  const revenueByDate = Object.fromEntries(daily.map((d) => [d._id, d.revenue]));
  const dailySales = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekAgo);
    d.setDate(d.getDate() + i);
    const date = d.toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' });
    return { date, revenue: revenueByDate[date] || 0 };
  });

  res.json({
    today: { revenue: summary[0]?.revenue || 0, orders: summary[0]?.orders || 0 },
    activeMenus,
    lowStock,
    topMenus: topMenus.map((m) => ({ name: m._id, sold: m.sold, revenue: m.revenue })),
    dailySales,
    recentOrders,
  });
});

function makeOrderNumber() {
  const date = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' }).replace(/-/g, '');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `ORD-${date}-${rand}`;
}

module.exports = router;
