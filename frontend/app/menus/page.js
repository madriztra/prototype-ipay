'use client';

import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, X, UtensilsCrossed } from 'lucide-react';
import { api, rupiah, availablePortions } from '@/lib/api';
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

const CATEGORIES = ['Coffee', 'Non-Coffee', 'Food'];
const emptyForm = { name: '', category: 'Coffee', price: '', isActive: true, recipe: [] };

export default function MenusPage() {
  const [menus, setMenus] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
      const [menuData, ingredientData] = await Promise.all([api('/menus'), api('/ingredients')]);
      setMenus(menuData);
      setIngredients(ingredientData);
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
    setForm({ ...emptyForm, recipe: [{ ingredient: '', quantity: '' }] });
    setEditingId(null);
    setFormOpen(true);
  }

  function openEdit(menu) {
    setForm({
      name: menu.name,
      category: menu.category,
      price: menu.price,
      isActive: menu.isActive,
      recipe: menu.recipe.map((r) => ({ ingredient: r.ingredient?._id || '', quantity: r.quantity })),
    });
    setEditingId(menu._id);
    setFormOpen(true);
  }

  function updateRecipe(index, field, value) {
    const recipe = form.recipe.map((r, i) => (i === index ? { ...r, [field]: value } : r));
    setForm({ ...form, recipe });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const recipe = form.recipe
      .filter((r) => r.ingredient && r.quantity)
      .map((r) => ({ ingredient: r.ingredient, quantity: Number(r.quantity) }));

    const ids = recipe.map((r) => r.ingredient);
    if (new Set(ids).size !== ids.length) {
      setToast({ type: 'error', message: 'Ada bahan yang dipilih lebih dari sekali' });
      return;
    }

    setSaving(true);
    const body = { ...form, price: Number(form.price), recipe };

    try {
      if (editingId) {
        await api(`/menus/${editingId}`, { method: 'PUT', body });
        setToast({ message: `${form.name} berhasil diperbarui` });
      } else {
        await api('/menus', { method: 'POST', body });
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

  async function toggleActive(menu) {
    try {
      await api(`/menus/${menu._id}`, {
        method: 'PUT',
        body: {
          ...menu,
          isActive: !menu.isActive,
          recipe: menu.recipe.map((r) => ({ ingredient: r.ingredient?._id, quantity: r.quantity })),
        },
      });
      load();
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    }
  }

  async function handleDelete() {
    setSaving(true);
    try {
      await api(`/menus/${deleting._id}`, { method: 'DELETE' });
      setToast({ message: `${deleting.name} berhasil dihapus` });
      setDeleting(null);
      load();
    } catch (err) {
      setToast({ type: 'error', message: err.message });
    } finally {
      setSaving(false);
    }
  }

  const unitOf = (id) => ingredients.find((i) => i._id === id)?.unit || '';

  return (
    <>
      <PageHeader title="Menu" description="Atur menu, harga, dan resep yang menentukan pemakaian bahan baku.">
        <Button onClick={openCreate}>
          <Plus size={16} /> Tambah Menu
        </Button>
      </PageHeader>

      {error ? (
        <ErrorState message={error} onRetry={load} />
      ) : loading && menus.length === 0 ? (
        <Loading />
      ) : menus.length === 0 ? (
        <Card>
          <EmptyState icon={UtensilsCrossed} title="Belum ada menu" description="Tambahkan menu pertama kamu." />
        </Card>
      ) : (
        <Card>
          <div className="scrollbar-thin overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-stone-100 bg-stone-50/70 text-left text-[11px] uppercase tracking-wider text-stone-500">
                <th className="px-5 py-3 font-medium">Menu</th>
                <th className="px-5 py-3 font-medium">Harga</th>
                <th className="px-5 py-3 font-medium">Resep / Porsi</th>
                <th className="px-5 py-3 font-medium">Bisa Dibuat</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {menus.map((menu) => {
                const portions = availablePortions(menu);
                return (
                  <tr key={menu._id} className="align-top hover:bg-stone-50/60">
                    <td className="px-5 py-4">
                      <p className="font-medium">{menu.name}</p>
                      <p className="text-xs text-stone-500">{menu.category}</p>
                    </td>
                    <td className="px-5 py-4 tabular-nums">{rupiah(menu.price)}</td>
                    <td className="px-5 py-4">
                      <div className="flex max-w-sm flex-wrap gap-1.5">
                        {menu.recipe.map((r, i) => (
                          <span key={i} className="rounded-md bg-stone-100 px-2 py-0.5 text-xs text-stone-600">
                            {r.ingredient?.name ?? 'Bahan terhapus'} · {r.quantity} {r.ingredient?.unit}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <Badge color={portions === 0 ? 'red' : portions < 10 ? 'amber' : 'gray'}>
                        {portions} porsi
                      </Badge>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        onClick={() => toggleActive(menu)}
                        className={`relative h-5 w-9 rounded-full transition ${
                          menu.isActive ? 'bg-brand-600' : 'bg-stone-200'
                        }`}
                        title={menu.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                      >
                        <span
                          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
                            menu.isActive ? 'left-[18px]' : 'left-0.5'
                          }`}
                        />
                      </button>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" className="px-2" onClick={() => openEdit(menu)} title="Edit">
                          <Pencil size={15} />
                        </Button>
                        <Button variant="ghost" className="px-2" onClick={() => setDeleting(menu)} title="Hapus">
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
        </Card>
      )}

      <Modal
        open={formOpen}
        title={editingId ? 'Edit Menu' : 'Tambah Menu'}
        onClose={() => setFormOpen(false)}
        width="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Field label="Nama Menu">
            <input
              required
              className={inputClass}
              placeholder="contoh: Cappuccino"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Kategori">
              <select
                className={inputClass}
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Harga (Rp)">
              <input
                required
                type="number"
                min="0"
                className={inputClass}
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </Field>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium text-stone-700">Resep untuk 1 porsi</span>
              <button
                type="button"
                onClick={() => setForm({ ...form, recipe: [...form.recipe, { ingredient: '', quantity: '' }] })}
                className="flex items-center gap-1 text-xs font-medium text-stone-600 hover:text-stone-900"
              >
                <Plus size={14} /> Tambah bahan
              </button>
            </div>

            <div className="space-y-2 rounded-lg border border-stone-200 bg-stone-50/60 p-3">
              {form.recipe.map((r, i) => (
                <div key={i} className="flex items-center gap-2">
                  <select
                    required
                    className={`${inputClass} flex-1`}
                    value={r.ingredient}
                    onChange={(e) => updateRecipe(i, 'ingredient', e.target.value)}
                  >
                    <option value="">Pilih bahan...</option>
                    {ingredients.map((ing) => (
                      <option key={ing._id} value={ing._id}>
                        {ing.name}
                      </option>
                    ))}
                  </select>
                  <div className="relative w-36">
                    <input
                      required
                      type="number"
                      min="0.01"
                      step="any"
                      placeholder="Takaran"
                      className={`${inputClass} pr-12`}
                      value={r.quantity}
                      onChange={(e) => updateRecipe(i, 'quantity', e.target.value)}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-stone-400">
                      {unitOf(r.ingredient)}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={form.recipe.length === 1}
                    onClick={() => setForm({ ...form, recipe: form.recipe.filter((_, idx) => idx !== i) })}
                    className="rounded-md p-2 text-stone-400 hover:bg-stone-100 hover:text-stone-700 disabled:opacity-30"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="h-4 w-4 accent-brand-700"
            />
            Tampilkan di kasir
          </label>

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
        title="Hapus Menu"
        message={`Yakin ingin menghapus "${deleting?.name}"? Riwayat order tetap tersimpan.`}
        loading={saving}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}
