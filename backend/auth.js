const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('./models');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-ganti-di-production';
const TOKEN_EXPIRES = '8h'; // kira-kira satu shift kerja

if (!process.env.JWT_SECRET) {
  console.warn('JWT_SECRET belum diisi di .env, memakai secret default (jangan dipakai di production)');
}

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role });

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: 'Email dan password wajib diisi' });
  }

  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  // pesan sengaja dibuat sama, supaya tidak membocorkan email mana yang terdaftar
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: 'Email atau password salah' });
  }

  const token = jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, { expiresIn: TOKEN_EXPIRES });
  res.json({ token, user: publicUser(user) });
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

// middleware: wajib membawa header "Authorization: Bearer <token>"
async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Silakan login terlebih dahulu' });

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user) return res.status(401).json({ message: 'Akun tidak ditemukan' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: 'Sesi berakhir, silakan login kembali' });
  }
}

module.exports = { authRouter: router, requireAuth };
