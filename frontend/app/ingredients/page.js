'use client';

import { useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Package } from 'lucide-react';
import { api, number } from '@/lib/api';
import {
  PageHeader,
  Card,
  Button,
  Badge,
  Modal,
  ConfirmDialog,
  Field,
  inputClass,
  Toast,
  Loading,
  ErrorState,
  EmptyState,
} from '@/components/ui';

const emptyForm = { name: '', unit: 'gram', stock: '', minStock: '' };

export default function IngredientsPage() {
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [toast, setToast] = useState(null);

  async function load() {
    setLoading(true);
    setError('');
    try {
      setIngredients(await api('/ingredients'));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openCreate() {
    setForm(emptyForm);
    setEditingId(null);
    setFormOpen(true);
  }

  function openEdit(item) {
    setForm({ name: item.name, unit: item.unit, stock: item.stock, minStock: item.minStock });
    setEditingId(item._id);
    setFormOpen(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    const body = { ...form, stock: Number(form.stock), minStock: Number(form.minStock) };

    try {
      if (editingId) {
        await api(`/ingredients/${editingId}`, { method: 'PUT', body });
        setToast({ message: `${form.name} berhasil diperbarui` });
      } else {
        await api('/ingredients', { method: 'POST', body });
        setToast({ message: `${form.name} berhasil ditambahkan` });
      }
      setFormOpen(false);
      load();
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setSaving(true);
    try {
      await api(`/ingredients/${deleting._id}`, { method: 'DELETE' });
      setToast({ message: `${deleting.name} berhasil dihapus` });
      setDeleting(null);
      load();
    } catch (err) {
      setToast({ type: 'error', message: err.message });
      setDeleting(null);
    } finally {
      setSaving(false);
    }
  }

  const lowCount = ingredients.filter((i) => i.isLowStock).length;
  const filtered = ingredients
    .filter((i) => filter === 'all' || i.isLowStock)
    .filter((i) => i.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <>
      <PageHeader title="Bahan Baku" description="Kelola stok bahan baku dan batas minimum restock.">
        <Button onClick={openCreate}>
          <Plus size={16} /> Tambah Bahan
        </Button>
      </PageHeader>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : (
        <Card>
          <div className="flex flex-col gap-3 border-b border-zinc-100 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex w-fit gap-1 rounded-lg bg-zinc-100 p-1">
              {[
                ['all', `Semua (${ingredients.length})`],
                ['low', `Stok Menipis (${lowCount})`],
              ].map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setFilter(key)}
                  className={`rounded-md px-3 py-1.5 text-sm transition ${
                    filter === key ? 'bg-white font-medium shadow-sm' : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                className={`${inputClass} pl-9`}
                placeholder="Cari bahan..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {loading && ingredients.length === 0 ? (
            <Loading />
          ) : filtered.length === 0 ? (
            <EmptyState icon={Package} title="Tidak ada bahan" description="Coba ubah filter atau kata kunci." />
          ) : (
            <div className="scrollbar-thin overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead>
                <tr className="border-b border-zinc-100 bg-zinc-50/70 text-left text-[11px] uppercase tracking-wider text-zinc-500">
                  <th className="px-5 py-3 font-medium">Nama Bahan</th>
                  <th className="px-5 py-3 font-medium">Stok</th>
                  <th className="px-5 py-3 font-medium">Minimum</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {filtered.map((item) => {
                  const percent = Math.min((item.stock / (item.minStock * 3 || 1)) * 100, 100);
                  return (
                    <tr key={item._id} className="hover:bg-zinc-50/60">
                      <td className="px-5 py-3.5 font-medium">{item.name}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="w-24 tabular-nums">
                            {number(item.stock)} <span className="text-zinc-400">{item.unit}</span>
                          </span>
                          <div className="h-1.5 w-28 rounded-full bg-zinc-100">
                            <div
                              className={`h-1.5 rounded-full ${item.isLowStock ? 'bg-rose-500' : 'bg-emerald-500'}`}
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 tabular-nums text-zinc-500">
                        {number(item.minStock)} {item.unit}
                      </td>
                      <td className="px-5 py-3.5">
                        {item.isLowStock ? <Badge color="red">Stok Menipis</Badge> : <Badge color="green">Aman</Badge>}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" className="px-2" onClick={() => openEdit(item)} title="Edit">
                            <Pencil size={15} />
                          </Button>
                          <Button variant="ghost" className="px-2" onClick={() => setDeleting(item)} title="Hapus">
                            <Trash2 size={15} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          )}
        </Card>
      )}

      <Modal open={formOpen} title={editingId ? 'Edit Bahan' : 'Tambah Bahan'} onClose={() => setFormOpen(false)}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Nama Bahan">
            <input
              required
              className={inputClass}
              placeholder="contoh: Susu Full Cream"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>
          <Field label="Satuan">
            <select
              className={inputClass}
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
            >
              <option value="gram">gram</option>
              <option value="ml">ml</option>
              <option value="pcs">pcs</option>
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Stok Saat Ini">
              <input
                required
                type="number"
                min="0"
                step="any"
                className={inputClass}
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
              />
            </Field>
            <Field label="Batas Minimum" hint="Peringatan muncul jika stok ≤ angka ini">
              <input
                required
                type="number"
                min="0"
                step="any"
                className={inputClass}
                value={form.minStock}
                onChange={(e) => setForm({ ...form, minStock: e.target.value })}
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={saving}>
              Simpan
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        title="Hapus Bahan"
        message={`Yakin ingin menghapus "${deleting?.name}"? Tindakan ini tidak bisa dibatalkan.`}
        loading={saving}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}
