'use client';

import { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, SlidersHorizontal, History } from 'lucide-react';
import { api, number } from '@/lib/api';
import { PageHeader, Card, Loading, ErrorState, EmptyState, inputClass } from '@/components/ui';

const TYPES = {
  order: { label: 'Order', icon: ArrowDownRight, className: 'bg-rose-50 text-rose-700' },
  restock: { label: 'Restock', icon: ArrowUpRight, className: 'bg-emerald-50 text-emerald-700' },
  adjustment: { label: 'Penyesuaian', icon: SlidersHorizontal, className: 'bg-amber-50 text-amber-700' },
};

export default function StockHistoryPage() {
  const [movements, setMovements] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [type, setType] = useState('');
  const [ingredient, setIngredient] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);

  // bisa dibuka dari halaman Bahan Baku: /stock-history?ingredient=<id>
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('ingredient');
    if (id) setIngredient(id);
    api('/ingredients').then(setIngredients).catch(() => {});
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams({ limit: 100 });
    if (type) params.set('type', type);
    if (ingredient) params.set('ingredient', ingredient);

    setLoading(true);
    setError('');
    api(`/stock-movements?${params}`)
      .then(setMovements)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [type, ingredient, ready]);

  return (
    <>
      <PageHeader
        title="Riwayat Stok"
        description="Setiap perubahan stok tercatat otomatis: terpakai oleh order, restock, atau penyesuaian manual."
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-stone-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="scrollbar-thin flex w-fit max-w-full gap-1 overflow-x-auto rounded-lg bg-stone-100 p-1">
            {[['', 'Semua'], ...Object.entries(TYPES).map(([k, v]) => [k, v.label])].map(([key, label]) => (
              <button
                key={key}
                onClick={() => setType(key)}
                className={`shrink-0 rounded-md px-3 py-1.5 text-sm transition ${
                  type === key ? 'bg-white font-medium shadow-sm' : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <select className={`${inputClass} sm:w-56`} value={ingredient} onChange={(e) => setIngredient(e.target.value)}>
            <option value="">Semua bahan</option>
            {ingredients.map((i) => (
              <option key={i._id} value={i._id}>
                {i.name}
              </option>
            ))}
          </select>
        </div>

        {error ? (
          <div className="p-4">
            <ErrorState message={error} />
          </div>
        ) : loading && movements.length === 0 ? (
          <Loading />
        ) : movements.length === 0 ? (
          <EmptyState icon={History} title="Belum ada riwayat" description="Perubahan stok akan muncul di sini." />
        ) : (
          <div className={`scrollbar-thin overflow-x-auto transition-opacity ${loading ? 'opacity-50' : ''}`}>
            <table className="w-full min-w-[820px] text-sm">
              <thead>
                <tr className="border-b border-stone-100 bg-stone-50/70 text-left text-[11px] uppercase tracking-wider text-stone-500">
                  <th className="px-5 py-3 font-medium">Waktu</th>
                  <th className="px-5 py-3 font-medium">Bahan</th>
                  <th className="px-5 py-3 font-medium">Tipe</th>
                  <th className="px-5 py-3 text-right font-medium">Perubahan</th>
                  <th className="px-5 py-3 text-right font-medium">Stok Akhir</th>
                  <th className="px-5 py-3 font-medium">Keterangan</th>
                  <th className="px-5 py-3 font-medium">Oleh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {movements.map((m) => {
                  const t = TYPES[m.type];
                  const unit = m.ingredient?.unit || '';
                  return (
                    <tr key={m._id} className="hover:bg-stone-50/60">
                      <td className="whitespace-nowrap px-5 py-3.5 text-stone-500">
                        {new Date(m.createdAt).toLocaleString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="px-5 py-3.5 font-medium">{m.ingredient?.name ?? 'Bahan terhapus'}</td>
                      <td className="px-5 py-3.5">
                        <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${t.className}`}>
                          <t.icon size={12} /> {t.label}
                        </span>
                      </td>
                      <td
                        className={`whitespace-nowrap px-5 py-3.5 text-right font-semibold tabular-nums ${
                          m.quantity < 0 ? 'text-rose-600' : 'text-emerald-600'
                        }`}
                      >
                        {m.quantity > 0 ? '+' : ''}
                        {number(m.quantity)} <span className="font-normal text-stone-400">{unit}</span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right tabular-nums text-stone-600">
                        {m.stockAfter != null ? `${number(m.stockAfter)} ${unit}` : '-'}
                      </td>
                      <td className="px-5 py-3.5 text-stone-600">
                        {m.orderNumber ? <span className="font-mono text-xs">{m.orderNumber}</span> : m.note || '-'}
                      </td>
                      <td className="px-5 py-3.5 text-stone-500">{m.user || '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
