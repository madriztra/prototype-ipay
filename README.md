# Prototype — F&B Management

Aplikasi sederhana untuk mengelola menu, kasir, dan stok bahan baku pada bisnis F&B.
Setiap order yang di-checkout akan otomatis mengurangi stok bahan baku sesuai resep menu.

## Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, Tailwind CSS
- **Backend:** Node.js, Express 5, Mongoose
- **Database:** MongoDB Atlas

## Struktur

```
prototype/
├── backend/
│   ├── server.js     # setup express, koneksi database, error handler
│   ├── models.js     # schema Ingredient, Menu, Order
│   ├── routes.js     # semua endpoint REST API
│   └── seed.js       # data contoh
└── frontend/
    ├── app/
    │   ├── page.js           # Dashboard
    │   ├── cashier/page.js   # Kasir
    │   ├── menus/page.js     # Menu & resep
    │   └── ingredients/page.js
    ├── components/
    └── lib/api.js    # helper fetch ke backend
```

## Menjalankan

```bash
npm run install:all                          # install root, backend, frontend
cp backend/.env.example backend/.env         # isi MONGODB_URI dari MongoDB Atlas
cp frontend/.env.example frontend/.env.local
npm run seed                                 # opsional, isi data contoh
npm run dev                                  # backend + frontend jalan bersamaan
```

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:5000`

## Pembayaran (iPaymu)

Kasir mendukung dua metode: **Tunai** dan **iPaymu** (QRIS, Virtual Account, e-wallet).

1. Kasir memilih iPaymu, backend membuat order berstatus `pending` lalu meminta sesi pembayaran ke iPaymu (Redirect Payment API).
2. Halaman pembayaran iPaymu terbuka di tab baru.
3. Status dicek berkala ke API iPaymu (Check Transaction / History). Callback `notifyUrl` juga didukung jika backend punya URL publik.
4. Setelah status lunas, order menjadi `paid` dan stok bahan dikurangi dalam satu transaction.

Isi `IPAYMU_VA` dan `IPAYMU_API_KEY` di `backend/.env` (menu Integrasi di dashboard sandbox iPaymu).

## API Endpoint

| Method | Endpoint               | Keterangan                                  |
| ------ | ---------------------- | ------------------------------------------- |
| GET    | `/api/dashboard`       | Ringkasan omzet, menu terlaris, stok menipis |
| GET    | `/api/ingredients`     | Daftar bahan baku                           |
| POST   | `/api/ingredients`     | Tambah bahan                                |
| PUT    | `/api/ingredients/:id` | Update bahan                                |
| DELETE | `/api/ingredients/:id` | Hapus bahan (ditolak jika masih dipakai menu) |
| GET    | `/api/menus`           | Daftar menu + resep (`?active=true` untuk kasir) |
| POST   | `/api/menus`           | Tambah menu                                 |
| PUT    | `/api/menus/:id`       | Update menu                                 |
| DELETE | `/api/menus/:id`       | Hapus menu                                  |
| GET    | `/api/orders`          | Riwayat order                               |
| POST   | `/api/orders`          | Checkout (`paymentMethod`: `cash` / `ipaymu`) |
| GET    | `/api/orders/:id/payment` | Cek & sinkronkan status pembayaran iPaymu |
| POST   | `/api/payments/ipaymu/notify` | Callback dari iPaymu                  |
