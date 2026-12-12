'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Wallet,
  Receipt,
  UtensilsCrossed,
  AlertTriangle,
  RefreshCw,
  ArrowRight,
  PackageCheck,
  TrendingUp,
  TrendingDown,
} from 'lucide-react';
import { api, rupiah, number } from '@/lib/api';
import { PageHeader, Card, Button, Badge, Loading, ErrorState, EmptyState } from '@/components/ui';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError('');
    try {
      setData(await api('/dashboard'));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const today = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  // perbandingan omzet hari ini vs kemarin
  const sales = data?.dailySales || [];
  const yesterday = sales[sales.length - 2]?.revenue || 0;
  const trend = yesterday ? Math.round(((data?.today.revenue - yesterday) / yesterday) * 100) : null;

  return (
    <>
      <PageHeader title="Dashboard" description={today}>
        <Button variant="secondary" onClick={load} loading={loading && !!data}>
          {!(loading && data) && <RefreshCw size={15} />}
          Refresh
        </Button>
      </PageHeader>

      {error && <ErrorState message={error} onRetry={load} />}
      {!data && loading && <Loading />}

      {data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <Stat
              icon={Wallet}
              label="Omzet Hari Ini"
              value={rupiah(data.today.revenue)}
              footer={
                trend === null ? (
                  'Belum ada data kemarin'
                ) : (
                  <span className={`flex items-center gap-1 ${trend >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                    {trend >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                    {trend >= 0 ? '+' : ''}
                    {trend}% <span className="text-brand-200">vs kemarin</span>
                  </span>
                )
              }
              highlight
            />
            <Stat icon={Receipt} label="Order Hari Ini" value={number(data.today.orders)} footer="Transaksi lunas" />
            <Stat icon={UtensilsCrossed} label="Menu Aktif" value={number(data.activeMenus)} footer="Tampil di kasir" />
            <Stat
              icon={AlertTriangle}
              label="Stok Menipis"
              value={number(data.lowStock.length)}
              footer={data.lowStock.length ? 'Perlu segera restock' : 'Semua stok aman'}
              danger={data.lowStock.length > 0}
              wide
            />
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <Card title="Penjualan 7 Hari Terakhir" className="xl:col-span-2">
              <SalesChart data={sales} />
            </Card>

            <Card
              title="Perlu Restock"
              action={
                <Link href="/ingredients" className="flex items-center gap-1 text-xs text-stone-500 hover:text-stone-900">
                  Lihat semua <ArrowRight size={13} />
                </Link>
              }
            >
              {data.lowStock.length === 0 ? (
                <EmptyState icon={PackageCheck} title="Semua stok aman" />
              ) : (
                <ul className="divide-y divide-stone-100">
                  {data.lowStock.map((item) => (
                    <li key={item._id} className="px-5 py-3.5">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium">{item.name}</p>
                        <Badge color="red">
                          {number(item.stock)} {item.unit}
                        </Badge>
                      </div>
                      <div className="mt-2 flex items-center gap-3">
                        <div className="h-1 flex-1 rounded-full bg-stone-100">
                          <div
                            className="h-1 rounded-full bg-rose-500"
                            style={{ width: `${Math.min((item.stock / (item.minStock || 1)) * 100, 100)}%` }}
                          />
                        </div>
                        <span className="text-xs text-stone-400">
                          min {number(item.minStock)} {item.unit}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card title="Menu Terlaris Hari Ini">
              {data.topMenus.length === 0 ? (
                <EmptyState title="Belum ada penjualan hari ini" />
              ) : (
                <ul className="space-y-4 p-5">
                  {data.topMenus.map((menu, i) => (
                    <li key={menu.name} className="flex items-center gap-4">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${
                          i === 0 ? 'bg-stone-950 text-white' : 'bg-stone-100 text-stone-500'
                        }`}
                      >
                        {i + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="mb-1.5 flex items-center justify-between gap-2 text-sm">
                          <span className="truncate font-medium">{menu.name}</span>
                          <span className="shrink-0 text-stone-500">{menu.sold} terjual</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-stone-100">
                          <div
                            className={`h-1.5 rounded-full ${i === 0 ? 'bg-brand-500' : 'bg-stone-300'}`}
                            style={{ width: `${(menu.sold / data.topMenus[0].sold) * 100}%` }}
                          />
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title="Transaksi Terakhir">
              {data.recentOrders.length === 0 ? (
                <EmptyState title="Belum ada transaksi" />
              ) : (
                <ul className="divide-y divide-stone-100">
                  {data.recentOrders.map((order) => (
                    <li key={order._id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 font-mono text-xs text-stone-500">
                          {order.orderNumber}
                          <Badge color={order.paymentMethod === 'ipaymu' ? 'brand' : 'gray'}>
                            {order.paymentMethod === 'ipaymu' ? 'iPaymu' : 'Tunai'}
                          </Badge>
                        </p>
                        <p className="mt-1 truncate text-sm">
                          {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-semibold">{rupiah(order.total)}</p>
                        <p className="text-xs text-stone-500">
                          {new Date(order.createdAt).toLocaleString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

function Stat({ icon: Icon, label, value, footer, danger, highlight, wide }) {
  if (highlight) {
    return (
      <div className="relative col-span-2 overflow-hidden rounded-2xl bg-gradient-to-br from-brand-700 via-brand-900 to-black p-4 text-white shadow-xl shadow-brand-900/25 sm:col-span-1 sm:p-5">
        <div className="grain absolute inset-0" />
        <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-brand-300/15 blur-2xl" />
        <div className="relative flex items-center justify-between">
          <p className="text-sm text-brand-100">{label}</p>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
            <Icon size={17} />
          </div>
        </div>
        <p className="relative mt-3 text-2xl font-semibold tracking-tight sm:text-[26px]">{value}</p>
        <div className="relative mt-1 text-xs text-brand-200">{footer}</div>
      </div>
    );
  }

  return (
    <div className={`rounded-2xl border border-stone-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)] sm:p-5 ${wide ? 'col-span-2 sm:col-span-1' : ''}`}>
      <div className="flex items-center justify-between">
        <p className="text-sm text-stone-500">{label}</p>
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-xl ${
            danger ? 'bg-rose-50 text-rose-600' : 'bg-stone-100 text-stone-600'
          }`}
        >
          <Icon size={17} />
        </div>
      </div>
      <p className={`mt-3 text-xl font-semibold tracking-tight sm:text-[26px] ${danger ? 'text-rose-600' : ''}`}>{value}</p>
      <p className="mt-1 text-xs text-stone-400">{footer}</p>
    </div>
  );
}

function SalesChart({ data }) {
  const max = Math.max(...data.map((d) => d.revenue), 1);
  const total = data.reduce((sum, d) => sum + d.revenue, 0);
  const average = total / (data.length || 1);

  return (
    <div className="p-5">
      <div className="flex flex-wrap items-end gap-x-8 gap-y-2">
        <div>
          <p className="text-xs text-stone-500">Total 7 hari</p>
          <p className="font-serif text-3xl tracking-tight">{rupiah(total)}</p>
        </div>
        <div>
          <p className="text-xs text-stone-500">Rata-rata per hari</p>
          <p className="font-serif text-3xl tracking-tight text-stone-400">{rupiah(average)}</p>
        </div>
      </div>

      <div className="relative mt-6 h-52">
        {/* garis bantu */}
        <div className="pointer-events-none absolute inset-x-0 top-0 bottom-7 flex flex-col justify-between">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="border-t border-dashed border-stone-100" />
          ))}
        </div>

        <div className="relative flex h-full items-end gap-2 sm:gap-4">
          {data.map((d, i) => {
            const isToday = i === data.length - 1;
            const label = new Date(d.date).toLocaleDateString('id-ID', { weekday: 'short' });
            return (
              <div key={d.date} className="group flex h-full flex-1 flex-col items-center gap-2">
                <div className="relative flex w-full flex-1 items-end justify-center">
                  <span className="absolute -top-1 z-10 -translate-y-full whitespace-nowrap rounded-md bg-stone-900 px-2 py-1 text-[11px] text-white opacity-0 transition group-hover:opacity-100">
                    {rupiah(d.revenue)}
                  </span>
                  <div
                    className={`w-full max-w-12 rounded-lg transition-all ${
                      isToday
                        ? 'bg-gradient-to-t from-brand-900 to-brand-500'
                        : 'bg-stone-200/80 group-hover:bg-stone-300'
                    }`}
                    style={{ height: `${Math.max((d.revenue / max) * 100, 3)}%` }}
                  />
                </div>
                <span className={`text-xs ${isToday ? 'font-semibold text-brand-700' : 'text-stone-500'}`}>{label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
