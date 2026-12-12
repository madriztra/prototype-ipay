const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const TOKEN_KEY = 'prototype_token';

export const getToken = () => (typeof window === 'undefined' ? null : localStorage.getItem(TOKEN_KEY));
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
  } catch {
    throw new Error('Tidak bisa terhubung ke server. Pastikan backend sudah berjalan.');
  }

  const data = await res.json().catch(() => ({}));

  // token tidak valid / kedaluwarsa: kembali ke halaman login
  if (res.status === 401 && !path.startsWith('/auth/login')) {
    clearToken();
    if (window.location.pathname !== '/login') window.location.href = '/login';
  }

  if (!res.ok) throw new Error(data.message || 'Terjadi kesalahan');
  return data;
}

export const rupiah = (value) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(
    value || 0
  );

export const number = (value) => new Intl.NumberFormat('id-ID').format(value || 0);

// berapa porsi yang masih bisa dibuat dari stok sekarang
export function availablePortions(menu) {
  if (!menu.recipe?.length) return 0;
  return Math.min(
    ...menu.recipe.map((r) => (r.ingredient ? Math.floor(r.ingredient.stock / r.quantity) : 0))
  );
}
