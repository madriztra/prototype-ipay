require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const routes = require('./routes');
const { authRouter, requireAuth } = require('./auth');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true })); // callback iPaymu dikirim sebagai form-urlencoded

app.get('/', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRouter);

// semua endpoint lain wajib login, kecuali callback dari server iPaymu
app.use('/api', (req, res, next) => (req.path === '/payments/ipaymu/notify' ? next() : requireAuth(req, res, next)));
app.use('/api', routes);

app.use((req, res) => res.status(404).json({ message: 'Endpoint tidak ditemukan' }));

// error handler global
app.use((err, req, res, next) => {
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors).map((e) => e.message).join(', ');
    return res.status(400).json({ message });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'ID tidak valid' });
  }
  if (err.code === 11000) {
    return res.status(400).json({ message: 'Nama sudah digunakan' });
  }

  console.error(err);
  res.status(err.status || 500).json({ message: err.message || 'Terjadi kesalahan pada server' });
});

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('MongoDB connected');
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('Gagal konek ke MongoDB:', err.message);
    process.exit(1);
  });
