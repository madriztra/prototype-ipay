const crypto = require('crypto');

const BASE_URL = process.env.IPAYMU_BASE_URL || 'https://sandbox.ipaymu.com';
const VA = process.env.IPAYMU_VA;
const API_KEY = process.env.IPAYMU_API_KEY;

// format YYYYMMDDHHmmss (WIB)
function timestamp() {
  const d = new Date(Date.now() + 7 * 3600 * 1000);
  return d.toISOString().replace(/[-T:]/g, '').slice(0, 14);
}

// signature = HMAC-SHA256("POST:VA:sha256(body):API_KEY", API_KEY)
function sign(body) {
  const bodyHash = crypto.createHash('sha256').update(body).digest('hex').toLowerCase();
  const stringToSign = `POST:${VA}:${bodyHash}:${API_KEY}`;
  return crypto.createHmac('sha256', API_KEY).update(stringToSign).digest('hex');
}

async function request(path, payload) {
  if (!VA || !API_KEY) {
    throw Object.assign(new Error('IPAYMU_VA dan IPAYMU_API_KEY belum diisi di .env'), { status: 500 });
  }

  const body = JSON.stringify(payload);
  const res = await fetch(`${BASE_URL}/api/v2${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      va: VA,
      signature: sign(body),
      timestamp: timestamp(),
    },
    body,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.Status !== 200) {
    throw Object.assign(new Error(`iPaymu: ${data.Message || 'request gagal'}`), { status: 502 });
  }
  return data.Data;
}

/**
 * Direct Payment: iPaymu langsung mengembalikan data pembayaran
 * (QRIS / nomor VA / kode gerai) untuk ditampilkan di halaman kita sendiri.
 */
function createDirectPayment(order, { method, channel, referenceId, notifyUrl }) {
  return request('/payment/direct', {
    name: 'Pelanggan Prototype',
    phone: '081234567890',
    email: 'pelanggan@example.com',
    amount: order.total,
    comments: `Pembayaran ${order.orderNumber}`,
    notifyUrl,
    referenceId,
    paymentMethod: method, // qris | va | cstore
    paymentChannel: channel, // mpm | bca | bni | ... | alfamart | indomaret
  });
}

function checkTransaction(transactionId) {
  return request('/transaction', { transactionId: String(transactionId) });
}

// status iPaymu: 1 = berhasil, 6 = berhasil (belum settle), 0 = pending,
// 2 batal, 4 error, 5 gagal, -2 expired
function mapStatus(code) {
  const n = Number(code);
  if (n === 1 || n === 6) return 'paid';
  if ([2, 4, 5, -2].includes(n)) return 'failed';
  return 'pending';
}

module.exports = { createDirectPayment, checkTransaction, mapStatus, isSandbox: BASE_URL.includes('sandbox') };
