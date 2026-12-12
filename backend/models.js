const mongoose = require('mongoose');
const { Schema, model } = mongoose;

const ingredientSchema = new Schema(
  {
    name: { type: String, required: [true, 'Nama bahan wajib diisi'], trim: true, unique: true },
    unit: { type: String, required: true, enum: ['gram', 'ml', 'pcs'] },
    stock: { type: Number, required: true, min: [0, 'Stok tidak boleh negatif'], default: 0 },
    minStock: { type: Number, required: true, min: 0, default: 0 },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

ingredientSchema.virtual('isLowStock').get(function () {
  return this.stock <= this.minStock;
});

const menuSchema = new Schema(
  {
    name: { type: String, required: [true, 'Nama menu wajib diisi'], trim: true, unique: true },
    category: { type: String, required: true, enum: ['Coffee', 'Non-Coffee', 'Food'] },
    price: { type: Number, required: [true, 'Harga wajib diisi'], min: 0 },
    // takaran bahan untuk 1 porsi
    recipe: {
      type: [
        {
          _id: false,
          ingredient: { type: Schema.Types.ObjectId, ref: 'Ingredient', required: true },
          quantity: { type: Number, required: true, min: 0.01 },
        },
      ],
      validate: [(v) => v.length > 0, 'Resep minimal berisi 1 bahan'],
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const orderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true },
    // nama & harga disimpan ulang supaya riwayat tidak berubah kalau harga menu diganti
    items: [
      {
        _id: false,
        menu: { type: Schema.Types.ObjectId, ref: 'Menu' },
        name: String,
        price: Number,
        quantity: { type: Number, min: 1 },
        subtotal: Number,
      },
    ],
    total: { type: Number, required: true },
    // bahan yang dipakai order ini, dikurangi dari stok saat order lunas
    stockUsage: [
      {
        _id: false,
        ingredient: { type: Schema.Types.ObjectId, ref: 'Ingredient' },
        quantity: Number,
      },
    ],
    paymentMethod: { type: String, enum: ['cash', 'ipaymu'], default: 'cash' },
    status: { type: String, enum: ['pending', 'paid', 'failed'], default: 'pending' },
    payment: {
      referenceId: String,
      transactionId: String,
      method: String, // qris | va | cstore
      channel: String,
      paymentName: String,
      paymentNo: String, // nomor VA / kode bayar / string QRIS
      qrString: String,
      qrImage: String,
      total: Number, // total yang dibayar pelanggan (termasuk fee jika ada)
      fee: Number,
      expired: String,
      attempts: { type: Number, default: 0 },
      state: String, // waiting | failed (expired/gagal, bisa pilih metode lain)
    },
    paidAt: Date,
  },
  { timestamps: true }
);

module.exports = {
  Ingredient: model('Ingredient', ingredientSchema),
  Menu: model('Menu', menuSchema),
  Order: model('Order', orderSchema),
};
