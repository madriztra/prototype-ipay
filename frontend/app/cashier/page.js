'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Banknote,
  QrCode,
  Coffee,
  CupSoda,
  Croissant,
} from 'lucide-react';
import { api, rupiah, number, availablePortions } from '@/lib/api';
import { PageHeader, Card, Button, Modal, Toast, Loading, ErrorState, EmptyState, inputClass } from '@/components/ui';
import Receipt, { PrintReceiptButton } from '@/components/Receipt';

const CATEGORIES = ['Semua', 'Coffee', 'Non-Coffee', 'Food'];
const CATEGORY_STYLE = {
  Coffee: { icon: Coffee, className: 'bg-brand-50 text-brand-700' },
  'Non-Coffee': { icon: CupSoda, className: 'bg-stone-100 text-stone-700' },
  Food: { icon: Croissant, className: 'bg-amber-50 text-amber-800' },
};

export default function CashierPage() {
  const router = useRouter();
  const [menus, setMenus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('Semua');
  const [cart, setCart] = useState([]); // [{ menu, quantity }]
  const [checkingOut, setCheckingOut] = useState(false);
  const [toast, setToast] = useState(null);

  const [payOpen, setPayOpen] = useState(false);
  const [method, setMethod] = useState('cash');
  const [cashReceived, setCashReceived] = useState('');
  const [paidOrder, setPaidOrder] = useState(null); // order tunai yang baru lunas (untuk struk)


  async function load() {
    setLoading(true);
    setError('');
    try {
      setMenus(await api('/menus?active=true'));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function addToCart(menu) {
    setCart((prev) => {
      const existing = prev.find((c) => c.menu._id === menu._id);
      if (existing) {
        return prev.map((c) => (c.menu._id === menu._id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { menu, quantity: 1 }];
    });
  }

  function changeQty(menuId, delta) {
    setCart((prev) =>
      prev
        .map((c) => (c.menu._id === menuId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  }

  function openPayment() {
    setMethod('cash');
    setCashReceived('');
    setPayOpen(true);
  }

  async function checkout() {
    const items = cart.map((c) => ({ menuId: c.menu._id, quantity: c.quantity }));
    setCheckingOut(true);
    try {
      const { order } = await api('/orders', {
        method: 'POST',
        body: { items, paymentMethod: method, cashReceived: method === 'cash' ? Number(cashReceived) : undefined },
      });

      if (method === 'cash') {
        setCheckingOut(false);
        setPayOpen(false);
        setCart([]);
        setPaidOrder(order);
        load();
      } else {
        // non-tunai: lanjut ke halaman pembayaran kita sendiri
        router.push(`/payment/${order._id}`);
      }
    } catch (err) {
      setToast({ type: 'error', message: err.message });
      setCheckingOut(false);
    }
  }

  const visibleMenus = menus.filter((m) => category === 'Semua' || m.category === category);
  const total = cart.reduce((sum, c) => sum + c.menu.price * c.quantity, 0);
  const totalItems = cart.reduce((sum, c) => sum + c.quantity, 0);

  return (
    <>
      <PageHeader title="Kasir" description="Pilih menu, lalu checkout. Stok bahan baku akan berkurang otomatis." />

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="scrollbar-thin -mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-sm transition ${
                    category === c
                      ? 'bg-stone-950 text-white shadow-sm'
                      : 'border border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            {loading && menus.length === 0 ? (
              <Loading />
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                {visibleMenus.map((menu) => {
                  const portions = availablePortions(menu);
                  const inCart = cart.find((c) => c.menu._id === menu._id)?.quantity || 0;
                  const soldOut = portions - inCart <= 0;
                  const style = CATEGORY_STYLE[menu.category] || CATEGORY_STYLE.Food;

                  return (
                    <button
                      key={menu._id}
                      onClick={() => addToCart(menu)}
                      disabled={soldOut}
                      className={`group relative flex flex-col rounded-2xl border bg-white p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${
                        inCart
                          ? 'border-brand-500 ring-1 ring-brand-500'
                          : 'border-stone-200/80 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-md disabled:hover:translate-y-0 disabled:hover:shadow-none'
                      }`}
                    >
                      {inCart > 0 && (
                        <span className="absolute right-3 top-3 flex h-6 min-w-6 items-center justify-center rounded-full bg-stone-950 px-1.5 text-xs font-semibold text-white">
                          {inCart}
                        </span>
                      )}
                      <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${style.className}`}>
                        <style.icon size={19} />
                      </span>
                      <span className="mt-3 text-[11px] uppercase tracking-wider text-stone-400">{menu.category}</span>
                      <span className="mt-0.5 font-medium leading-snug">{menu.name}</span>
                      <span className="mt-3 text-sm font-semibold">{rupiah(menu.price)}</span>
                      <span className={`mt-0.5 text-xs ${portions < 10 ? 'text-rose-600' : 'text-stone-400'}`}>
                        {portions === 0 ? 'Bahan habis' : `Tersedia ±${portions} porsi`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <Card className="flex h-fit flex-col lg:sticky lg:top-10">
            <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
              <h2 className="text-sm font-semibold">Pesanan</h2>
              {cart.length > 0 && (
                <button onClick={() => setCart([])} className="flex items-center gap-1 text-xs text-stone-500 hover:text-rose-600">
                  <Trash2 size={13} /> Kosongkan
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <EmptyState icon={ShoppingBag} title="Keranjang kosong" description="Klik menu untuk menambahkan." />
            ) : (
              <ul className="divide-y divide-stone-100">
                {cart.map(({ menu, quantity }) => (
                  <li key={menu._id} className="flex items-center gap-3 px-5 py-3">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{menu.name}</p>
                      <p className="text-xs text-stone-500">{rupiah(menu.price)}</p>
                    </div>
                    <div className="flex items-center gap-1 rounded-lg border border-stone-200">
                      <button onClick={() => changeQty(menu._id, -1)} className="p-1.5 text-stone-500 hover:text-stone-900">
                        <Minus size={13} />
                      </button>
                      <span className="w-5 text-center text-sm tabular-nums">{quantity}</span>
                      <button
                        onClick={() => changeQty(menu._id, 1)}
                        disabled={quantity >= availablePortions(menu)}
                        className="p-1.5 text-stone-500 hover:text-stone-900 disabled:opacity-30"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                    <p className="w-24 text-right text-sm font-medium tabular-nums">{rupiah(menu.price * quantity)}</p>
                  </li>
                ))}
              </ul>
            )}

            <div className="space-y-3 border-t border-stone-100 p-5">
              <div className="flex justify-between text-sm text-stone-500">
                <span>Jumlah item</span>
                <span>{totalItems}</span>
              </div>
              <div className="flex justify-between text-base font-semibold">
                <span>Total</span>
                <span>{rupiah(total)}</span>
              </div>
              <Button variant="brand" className="w-full py-2.5" disabled={cart.length === 0} onClick={openPayment}>
                Bayar
              </Button>
            </div>
          </Card>
        </div>
      )}

      <Modal open={payOpen} title="Pembayaran" onClose={() => setPayOpen(false)} width="max-w-md">
        <div className="relative mb-5 overflow-hidden rounded-xl bg-gradient-to-br from-brand-700 via-brand-900 to-black px-5 py-4 text-white">
          <p className="text-xs text-brand-100">Total tagihan</p>
          <p className="font-serif text-4xl tracking-tight">{rupiah(total)}</p>
        </div>

        <p className="mb-2 text-sm font-medium text-stone-700">Metode pembayaran</p>
        <div className="grid grid-cols-2 gap-3">
          {[
            { key: 'cash', label: 'Tunai', desc: 'Bayar di kasir', icon: Banknote },
            { key: 'ipaymu', label: 'Non-Tunai', desc: 'QRIS, Virtual Account, gerai', icon: QrCode },
          ].map(({ key, label, desc, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setMethod(key)}
              className={`rounded-xl border p-4 text-left transition ${
                method === key ? 'border-brand-500 bg-brand-50/40 ring-1 ring-brand-500' : 'border-stone-200 hover:border-stone-300'
              }`}
            >
              <Icon size={20} className={method === key ? 'text-brand-700' : 'text-stone-400'} />
              <p className="mt-3 text-sm font-medium">{label}</p>
              <p className="text-xs text-stone-500">{desc}</p>
            </button>
          ))}
        </div>

        {method === 'cash' && (
          <div className="mt-5">
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Uang diterima</label>
            <input
              type="number"
              min="0"
              className={inputClass}
              placeholder="0"
              value={cashReceived}
              onChange={(e) => setCashReceived(e.target.value)}
            />
            <div className="mt-2 flex gap-2">
              {[total, 50000, 100000].map((v, i) => (
                <button
                  key={i}
                  onClick={() => setCashReceived(String(v))}
                  className="rounded-md border border-stone-200 px-2.5 py-1 text-xs text-stone-600 hover:bg-stone-50"
                >
                  {i === 0 ? 'Uang pas' : number(v)}
                </button>
              ))}
            </div>
            {Number(cashReceived) >= total && (
              <p className="mt-3 flex justify-between text-sm">
                <span className="text-stone-500">Kembalian</span>
                <span className="font-semibold">{rupiah(Number(cashReceived) - total)}</span>
              </p>
            )}
          </div>
        )}

        {method === 'ipaymu' && (
          <p className="mt-5 rounded-lg border border-stone-200 px-4 py-3 text-sm text-stone-600">
            Pelanggan memilih QRIS, Virtual Account, atau gerai di halaman pembayaran. Diproses oleh iPaymu, stok baru
            dikurangi setelah pembayaran berhasil.
          </p>
        )}

        <Button
          variant="brand"
          className="mt-6 w-full py-2.5"
          loading={checkingOut}
          disabled={method === 'cash' && Number(cashReceived) < total}
          onClick={checkout}
        >
          {method === 'cash' ? 'Konfirmasi Pembayaran' : 'Lanjut ke Pembayaran'}
        </Button>
      </Modal>

      <Modal open={!!paidOrder} title="Pembayaran Berhasil" onClose={() => setPaidOrder(null)} width="max-w-md">
        {paidOrder && (
          <>
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
              <div className="mx-auto max-w-[300px] overflow-hidden rounded-lg shadow-sm">
                <Receipt order={paidOrder} />
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <PrintReceiptButton order={paidOrder} className="flex-1" />
              <Button className="flex-1" onClick={() => setPaidOrder(null)}>
                Transaksi Baru
              </Button>
            </div>
          </>
        )}
      </Modal>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}
