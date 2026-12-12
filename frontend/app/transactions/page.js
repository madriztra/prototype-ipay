'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, ChevronLeft, ChevronRight, Receipt as ReceiptIcon, Eye, X } from 'lucide-react';
import { api, rupiah, number } from '@/lib/api';
import { PageHeader, Card, Button, Badge, Modal, Loading, ErrorState, EmptyState, inputClass } from '@/components/ui';
import Receipt, { PrintReceiptButton, paymentLabel } from '@/components/Receipt';

const STATUS = {
  paid: { label: 'Lunas', color: 'green' },
  pending: { label: 'Menunggu', color: 'amber' },
  failed: { label: 'Gagal', color: 'red' },
};

const emptyFilters = { search: '', status: '', method: '', from: '', to: '' };

export default function TransactionsPage() {
  const [filters, setFilters] = useState(emptyFilters);
  const [search, setSearch] = useState(''); // input mentah, di-debounce ke filters.search
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  // tunggu 300ms setelah user berhenti mengetik baru cari
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((f) => (f.search === search ? f : { ...f, search }));
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const params = new URLSearchParams({ page, limit: 10 });
    Object.entries(filters).forEach(([key, value]) => value && params.set(key, value));

    setLoading(true);
    setError('');
    api(`/orders?${params}`)
      .then(setResult)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [filters, page]);

  function updateFilter(key, value) {
    setFilters((f) => ({ ...f, [key]: value }));
    setPage(1);
  }

  function resetFilters() {
    setSearch('');
    setFilters(emptyFilters);
    setPage(1);
  }

  const hasFilter = Object.values(filters).some(Boolean);
  const orders = result?.data || [];
  const start = result ? (result.page - 1) * 10 + 1 : 0;
  const end = result ? start + orders.length - 1 : 0;

  return (
    <>
      <PageHeader title="Transaksi" description="Riwayat semua order, lengkap dengan status dan metode pembayaran." />

      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
        <SummaryCard label="Total transaksi" value={number(result?.total)} />
        <SummaryCard label="Transaksi lunas" value={number(result?.summary.paidCount)} />
        <SummaryCard label="Omzet (lunas)" value={rupiah(result?.summary.revenue)} dark />
      </div>

      <Card>
        <div className="flex flex-col gap-3 border-b border-stone-100 p-4 lg:flex-row lg:items-center">
          <div className="relative lg:w-64">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
            <input
              className={`${inputClass} pl-9`}
              placeholder="Cari no. order..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <select className={`${inputClass} sm:w-36`} value={filters.status} onChange={(e) => updateFilter('status', e.target.value)}>
              <option value="">Semua status</option>
              <option value="paid">Lunas</option>
              <option value="pending">Menunggu</option>
              <option value="failed">Gagal</option>
            </select>
            <select className={`${inputClass} sm:w-36`} value={filters.method} onChange={(e) => updateFilter('method', e.target.value)}>
              <option value="">Semua metode</option>
              <option value="cash">Tunai</option>
              <option value="ipaymu">iPaymu</option>
            </select>
            <input
              type="date"
              className={`${inputClass} sm:w-40`}
              value={filters.from}
              max={filters.to || undefined}
              onChange={(e) => updateFilter('from', e.target.value)}
              title="Dari tanggal"
            />
            <input
              type="date"
              className={`${inputClass} sm:w-40`}
              value={filters.to}
              min={filters.from || undefined}
              onChange={(e) => updateFilter('to', e.target.value)}
              title="Sampai tanggal"
            />
          </div>
          {hasFilter && (
            <button onClick={resetFilters} className="flex items-center gap-1 text-sm text-stone-500 hover:text-stone-900 lg:ml-auto">
              <X size={14} /> Reset filter
            </button>
          )}
        </div>

        {error ? (
          <div className="p-4">
            <ErrorState message={error} onRetry={() => setFilters({ ...filters })} />
          </div>
        ) : loading && !result ? (
          <Loading />
        ) : orders.length === 0 ? (
          <EmptyState icon={ReceiptIcon} title="Tidak ada transaksi" description="Coba ubah filter pencarian." />
        ) : (
          <div className={`scrollbar-thin overflow-x-auto transition-opacity ${loading ? 'opacity-50' : ''}`}>
            <table className="w-full min-w-[860px] text-sm">
              <thead>
                <tr className="border-b border-stone-100 bg-stone-50/70 text-left text-[11px] uppercase tracking-wider text-stone-500">
                  <th className="px-5 py-3 font-medium">No. Order</th>
                  <th className="px-5 py-3 font-medium">Waktu</th>
                  <th className="px-5 py-3 font-medium">Item</th>
                  <th className="px-5 py-3 font-medium">Kasir</th>
                  <th className="px-5 py-3 font-medium">Metode</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Total</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {orders.map((order) => (
                  <tr key={order._id} className="cursor-pointer hover:bg-stone-50/60" onClick={() => setSelected(order)}>
                    <td className="px-5 py-3.5 font-mono text-xs">{order.orderNumber}</td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-stone-500">
                      {new Date(order.createdAt).toLocaleString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="max-w-[220px] truncate px-5 py-3.5">
                      {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                    </td>
                    <td className="px-5 py-3.5 text-stone-500">{order.cashier?.name || '-'}</td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-stone-600">{paymentLabel(order)}</td>
                    <td className="px-5 py-3.5">
                      <Badge color={STATUS[order.status]?.color}>{STATUS[order.status]?.label}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold tabular-nums">{rupiah(order.total)}</td>
                    <td className="px-5 py-3.5 text-right">
                      <Eye size={15} className="inline text-stone-400" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {result && result.total > 0 && (
          <div className="flex items-center justify-between gap-3 border-t border-stone-100 px-5 py-3 text-sm">
            <p className="text-stone-500">
              {start}–{end} dari {number(result.total)}
            </p>
            <div className="flex items-center gap-1">
              <Button variant="secondary" className="px-2.5" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                <ChevronLeft size={15} />
              </Button>
              <span className="px-2 text-stone-600">
                {result.page} / {result.pages}
              </span>
              <Button
                variant="secondary"
                className="px-2.5"
                disabled={page >= result.pages}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight size={15} />
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Modal open={!!selected} title="Detail Transaksi" onClose={() => setSelected(null)} width="max-w-md">
        {selected && (
          <>
            <div className="mb-4 flex items-center justify-between">
              <Badge color={STATUS[selected.status]?.color}>{STATUS[selected.status]?.label}</Badge>
              <span className="text-xs text-stone-500">{paymentLabel(selected)}</span>
            </div>
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
              <div className="mx-auto max-w-[300px] overflow-hidden rounded-lg shadow-sm">
                <Receipt order={selected} />
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              {selected.status === 'paid' && <PrintReceiptButton order={selected} className="flex-1" />}
              {selected.status === 'pending' && selected.paymentMethod === 'ipaymu' && (
                <Link
                  href={`/payment/${selected._id}`}
                  className="inline-flex flex-1 items-center justify-center rounded-lg bg-stone-950 px-3.5 py-2 text-sm font-medium text-white hover:bg-stone-800"
                >
                  Lanjutkan Pembayaran
                </Link>
              )}
              <Button variant="secondary" className="flex-1" onClick={() => setSelected(null)}>
                Tutup
              </Button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}

function SummaryCard({ label, value, dark }) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl p-5 ${
        dark
          ? 'bg-gradient-to-br from-brand-700 via-brand-900 to-black text-white shadow-xl shadow-brand-900/20'
          : 'border border-stone-200 bg-white shadow-[0_1px_3px_rgba(41,26,15,0.05)]'
      }`}
    >
      {dark && <div className="grain absolute inset-0" />}
      <p className={`relative text-sm ${dark ? 'text-brand-100' : 'text-stone-500'}`}>{label}</p>
      <p className="relative mt-2 font-serif text-4xl tracking-tight">{value ?? '-'}</p>
    </div>
  );
}
