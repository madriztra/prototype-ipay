'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  QrCode,
  Landmark,
  Store,
  Copy,
  Check,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  FlaskConical,
} from 'lucide-react';
import { api, rupiah } from '@/lib/api';
import { Card, Button, Badge, Loading, ErrorState, Toast } from '@/components/ui';
import { PrintReceiptButton, paymentLabel } from '@/components/Receipt';

const CHANNELS = [
  {
    method: 'qris',
    title: 'QRIS',
    icon: QrCode,
    items: [{ channel: 'mpm', name: 'QRIS', desc: 'GoPay, OVO, DANA, ShopeePay & m-banking', color: '#1c1917' }],
  },
  {
    method: 'va',
    title: 'Virtual Account',
    icon: Landmark,
    items: [
      { channel: 'bca', name: 'BCA', color: '#0060af' },
      { channel: 'bni', name: 'BNI', color: '#f15a23' },
      { channel: 'bri', name: 'BRI', color: '#00529c' },
      { channel: 'mandiri', name: 'Mandiri', color: '#003d79' },
      { channel: 'bsi', name: 'BSI', color: '#00a39d' },
      { channel: 'permata', name: 'Permata', color: '#4d4d4f' },
      { channel: 'cimb', name: 'CIMB Niaga', color: '#7e1416' },
    ],
  },
  {
    method: 'cstore',
    title: 'Gerai Retail',
    icon: Store,
    items: [
      { channel: 'alfamart', name: 'Alfamart', color: '#e31e24' },
      { channel: 'indomaret', name: 'Indomaret', color: '#0054a6' },
    ],
  },
];

const findChannel = (method, channel) =>
  CHANNELS.find((g) => g.method === method)?.items.find((i) => i.channel === channel);

// "2026-12-12 08:05:00" (WIB) -> Date
const parseExpired = (value) => (value ? new Date(value.replace(' ', 'T') + '+07:00') : null);

export default function PaymentPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null); // { method, channel }
  const [picking, setPicking] = useState(false);
  const [paying, setPaying] = useState(false);
  const [checking, setChecking] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [toast, setToast] = useState(null);

  async function load({ manual } = {}) {
    if (manual) setChecking(true);
    try {
      const data = await api(`/orders/${id}/payment`);
      setOrder(data);
      if (manual && data.syncError) setToast({ type: 'error', message: data.syncError });
    } catch (err) {
      if (!order) setError(err.message);
      else if (manual) setToast({ type: 'error', message: err.message });
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const waiting = order?.status === 'pending' && order.payment?.state === 'waiting' && !picking;

  // cek status ke iPaymu setiap 4 detik selama menunggu pembayaran
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => load(), 4000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waiting]);

  async function pay() {
    setPaying(true);
    try {
      const data = await api(`/orders/${id}/pay`, { method: 'POST', body: selected });
      setOrder(data);
      setPicking(false);
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setPaying(false);
    }
  }

  async function simulate() {
    setSimulating(true);
    try {
      setOrder(await api(`/orders/${id}/simulate-payment`, { method: 'POST' }));
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setSimulating(false);
    }
  }

  if (error) return <ErrorState message={error} onRetry={() => load()} />;
  if (!order) return <Loading />;

  const paid = order.status === 'paid';
  const failed = order.payment?.state === 'failed';

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 lg:mb-8">
        <div>
          <Link href="/cashier" className="mb-3 inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900">
            <ArrowLeft size={15} /> Kembali ke Kasir
          </Link>
          <h1 className="font-serif text-4xl tracking-tight sm:text-[44px] sm:leading-none">Pembayaran</h1>
          <p className="mt-2 font-mono text-sm text-stone-500">{order.orderNumber}</p>
        </div>
        {order.sandbox && !paid && <Badge color="amber">Mode Sandbox</Badge>}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          {paid ? (
            <PaidState order={order} />
          ) : waiting ? (
            <WaitingState
              order={order}
              checking={checking}
              onCheck={() => load({ manual: true })}
              onChange={() => {
                setSelected({ method: order.payment.method, channel: order.payment.channel });
                setPicking(true);
              }}
              onCopy={() => setToast({ message: 'Disalin ke clipboard' })}
              onSimulate={simulate}
              simulating={simulating}
            />
          ) : (
            <Card>
              <div className="border-b border-stone-100 px-5 py-4 sm:px-6">
                <h2 className="font-semibold">Pilih metode pembayaran</h2>
                <p className="mt-0.5 text-sm text-stone-500">Semua transaksi diproses aman oleh iPaymu.</p>
              </div>

              {failed && !picking && (
                <div className="mx-5 mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 sm:mx-6">
                  <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                  Pembayaran sebelumnya kedaluwarsa atau gagal. Silakan pilih metode lagi.
                </div>
              )}

              <div className="space-y-6 p-5 sm:p-6">
                {CHANNELS.map(({ method, title, icon: Icon, items }) => (
                  <section key={method}>
                    <p className="mb-2.5 flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-stone-500">
                      <Icon size={14} /> {title}
                    </p>
                    <div className={`grid gap-2.5 ${method === 'qris' ? 'grid-cols-1' : 'grid-cols-2 sm:grid-cols-3'}`}>
                      {items.map((item) => {
                        const active = selected?.method === method && selected?.channel === item.channel;
                        return (
                          <button
                            key={item.channel}
                            onClick={() => setSelected({ method, channel: item.channel })}
                            className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition ${
                              active
                                ? 'border-brand-500 bg-brand-50/50 ring-1 ring-brand-500'
                                : 'border-stone-200 hover:border-stone-300 hover:bg-stone-50'
                            }`}
                          >
                            <ChannelMark item={item} />
                            <span className="min-w-0">
                              <span className="block text-sm font-medium">{item.name}</span>
                              {item.desc && <span className="block truncate text-xs text-stone-500">{item.desc}</span>}
                            </span>
                            {active && <CheckCircle2 size={17} className="ml-auto shrink-0 text-brand-600" />}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                ))}
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-stone-100 p-5 sm:flex-row sm:justify-end sm:p-6">
                {picking && (
                  <Button variant="secondary" onClick={() => setPicking(false)}>
                    Batal
                  </Button>
                )}
                <Button className="py-2.5 sm:px-6" disabled={!selected} loading={paying} onClick={pay}>
                  Bayar {rupiah(order.total)}
                </Button>
              </div>
            </Card>
          )}
        </div>

        <div className="lg:col-span-2">
          <OrderSummary order={order} />
        </div>
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}

function ChannelMark({ item, size = 'md' }) {
  const initials = item.name === 'QRIS' ? 'QRIS' : item.name.split(' ')[0].slice(0, 4).toUpperCase();
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-lg font-bold tracking-tight text-white ${
        size === 'lg' ? 'h-12 w-16 text-sm' : 'h-9 w-12 text-[10px]'
      }`}
      style={{ backgroundColor: item.color }}
    >
      {initials}
    </span>
  );
}

function useCountdown(target) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  if (!target || isNaN(target)) return null;
  return Math.max(0, Math.floor((target - now) / 1000));
}

function WaitingState({ order, checking, onCheck, onChange, onCopy, onSimulate, simulating }) {
  const { payment } = order;
  const channel = findChannel(payment.method, payment.channel);
  const expiredAt = parseExpired(payment.expired);
  const remaining = useCountdown(expiredAt);
  const timeUp = remaining === 0;

  const copy = (text) => {
    navigator.clipboard?.writeText(text);
    onCopy();
  };

  const format = (s) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return [h, m, sec]
      .filter((v, i) => v > 0 || i > 0)
      .map((v) => String(v).padStart(2, '0'))
      .join(':');
  };

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          {channel && <ChannelMark item={channel} />}
          <div>
            <p className="text-sm font-semibold">{payment.method === 'va' ? `Virtual Account ${channel?.name}` : channel?.name}</p>
            <p className="text-xs text-stone-500">{payment.paymentName || 'via iPaymu'}</p>
          </div>
        </div>
        {remaining !== null && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
              timeUp ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
            }`}
          >
            <Clock size={13} />
            {timeUp ? 'Waktu habis' : `Sisa ${format(remaining)}`}
          </span>
        )}
      </div>

      <div className="p-5 sm:p-6">
        <div className="text-center">
          <p className="text-sm text-stone-500">Total pembayaran</p>
          <p className="mt-1 font-serif text-5xl tracking-tight">{rupiah(payment.total)}</p>
          {payment.fee > 0 && <p className="mt-1 text-xs text-stone-400">Termasuk biaya layanan {rupiah(payment.fee)}</p>}
        </div>

        {payment.method === 'qris' ? (
          <div className="mt-6 flex flex-col items-center">
            <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
              {payment.qrString ? (
                <QRCodeSVG value={payment.qrString} size={220} level="M" />
              ) : payment.qrImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={payment.qrImage} alt="QRIS" className="h-[220px] w-[220px]" />
              ) : (
                <div className="flex h-[220px] w-[220px] items-center justify-center text-sm text-stone-400">QR tidak tersedia</div>
              )}
            </div>
            <p className="mt-4 max-w-xs text-center text-sm text-stone-500">
              Scan kode QR di atas menggunakan aplikasi e-wallet atau mobile banking.
            </p>
          </div>
        ) : (
          <div className="mt-6">
            <p className="mb-1.5 text-center text-xs text-stone-500">
              {payment.method === 'va' ? 'Nomor Virtual Account' : 'Kode Pembayaran'}
            </p>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-stone-50 px-4 py-3">
              <span className="font-mono text-lg font-semibold tracking-wider sm:text-xl">{payment.paymentNo}</span>
              <Button variant="secondary" className="shrink-0" onClick={() => copy(payment.paymentNo)}>
                <Copy size={14} /> Salin
              </Button>
            </div>

            <ol className="mt-5 space-y-2.5 text-sm text-stone-600">
              {(payment.method === 'va'
                ? [
                    `Buka aplikasi mobile banking atau ATM ${channel?.name}.`,
                    'Pilih menu Transfer → Virtual Account.',
                    'Masukkan nomor Virtual Account di atas.',
                    `Pastikan nominal ${rupiah(payment.total)}, lalu konfirmasi.`,
                  ]
                : [
                    `Datang ke kasir ${channel?.name} terdekat.`,
                    'Sampaikan ingin membayar tagihan iPaymu.',
                    'Tunjukkan kode pembayaran di atas.',
                    `Bayar sebesar ${rupiah(payment.total)} dan simpan struknya.`,
                  ]
              ).map((step, i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-stone-100 text-[11px] font-semibold text-stone-600">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </div>
        )}

        <div className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-stone-50 px-4 py-3 text-sm text-stone-600">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
          </span>
          Menunggu pembayaran, status dicek otomatis
        </div>

        <dl className="mt-4 divide-y divide-stone-100 rounded-xl border border-stone-200 text-sm">
          {[
            ['ID Transaksi iPaymu', payment.transactionId],
            ['Reference ID', payment.referenceId],
          ].map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <dt className="text-stone-500">{label}</dt>
              <dd className="flex items-center gap-2">
                <span className="font-mono text-xs font-medium">{value}</span>
                <button onClick={() => copy(value)} className="text-stone-400 hover:text-stone-700" title="Salin">
                  <Copy size={13} />
                </button>
              </dd>
            </div>
          ))}
        </dl>

        {order.sandbox && (
          <div className="mt-4 rounded-xl border border-dashed border-amber-300 bg-amber-50/60 p-4">
            <p className="flex items-center gap-2 text-sm font-medium text-amber-800">
              <FlaskConical size={15} /> Mode Sandbox
            </p>
            <p className="mt-1 text-xs text-amber-700">
              Simulasikan pelanggan sudah membayar tanpa membuka simulator iPaymu.
            </p>
            <Button variant="secondary" className="mt-3 w-full" loading={simulating} onClick={onSimulate}>
              Simulasi Pembayaran Berhasil
            </Button>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Button variant="secondary" className="flex-1" onClick={onChange}>
            Ganti metode
          </Button>
          <Button className="flex-1" loading={checking} onClick={onCheck}>
            {!checking && <RefreshCw size={15} />} Cek Status
          </Button>
        </div>
      </div>
    </Card>
  );
}

function PaidState({ order }) {
  const rows = [
    ['No. Order', order.orderNumber],
    ['Metode', paymentLabel(order)],
    ['Waktu', new Date(order.paidAt || order.updatedAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })],
    ['Total', rupiah(order.payment?.total || order.total)],
  ];

  return (
    <Card>
      <div className="animate-fade-up flex flex-col items-center px-6 pb-6 pt-10 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
          <CheckCircle2 size={36} className="text-emerald-600" />
        </div>
        <h2 className="mt-4 font-serif text-3xl">Pembayaran Berhasil</h2>
        <p className="mt-1 text-sm text-stone-500">Terima kasih! Stok bahan baku sudah diperbarui otomatis.</p>

        <dl className="mt-6 w-full max-w-sm divide-y divide-dashed divide-stone-200 rounded-xl border border-stone-200 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 px-4 py-3">
              <dt className="text-stone-500">{label}</dt>
              <dd className={`text-right font-medium ${label === 'No. Order' ? 'font-mono text-xs' : ''}`}>{value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 flex w-full max-w-sm flex-col gap-2 sm:flex-row">
          <PrintReceiptButton order={order} className="flex-1 py-2.5" />
          <Link
            href="/cashier"
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-stone-950 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-stone-800"
          >
            <Check size={16} /> Transaksi Baru
          </Link>
        </div>
      </div>
    </Card>
  );
}

function OrderSummary({ order }) {
  const fee = order.payment?.fee || 0;
  return (
    <Card title="Ringkasan Pesanan" className="lg:sticky lg:top-10">
      <ul className="divide-y divide-stone-100">
        {order.items.map((item, i) => (
          <li key={i} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
            <div className="min-w-0">
              <p className="truncate font-medium">{item.name}</p>
              <p className="text-xs text-stone-500">
                {item.quantity} × {rupiah(item.price)}
              </p>
            </div>
            <span className="shrink-0 tabular-nums">{rupiah(item.subtotal)}</span>
          </li>
        ))}
      </ul>
      <div className="space-y-2 border-t border-stone-100 px-5 py-4 text-sm">
        <div className="flex justify-between text-stone-500">
          <span>Subtotal</span>
          <span>{rupiah(order.total)}</span>
        </div>
        {fee > 0 && (
          <div className="flex justify-between text-stone-500">
            <span>Biaya layanan</span>
            <span>{rupiah(fee)}</span>
          </div>
        )}
        <div className="flex justify-between pt-1 text-base font-semibold">
          <span>Total</span>
          <span>{rupiah(order.payment?.total || order.total)}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 border-t border-stone-100 px-5 py-3 text-xs text-stone-500">
        <ShieldCheck size={14} className="text-brand-600" /> Pembayaran diproses aman oleh iPaymu
      </div>
    </Card>
  );
}
