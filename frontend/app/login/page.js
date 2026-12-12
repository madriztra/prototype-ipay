'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Loader2, AlertCircle, ArrowRight, Coffee, Package, ShieldCheck } from 'lucide-react';
import { api, getToken, setToken } from '@/lib/api';
import { useAuth } from '@/components/AuthGuard';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@prototype.id', password: 'admin123' },
  { label: 'Kasir', email: 'kasir@prototype.id', password: 'kasir123' },
];

export default function LoginPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // sudah login? langsung ke dashboard
  useEffect(() => {
    if (getToken()) router.replace('/');
  }, [router]);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const { token, user } = await api('/auth/login', { method: 'POST', body: { email, password } });
      setToken(token);
      setUser(user);
      router.replace('/');
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* panel brand */}
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-brand-800 via-brand-900 to-black p-12 text-white lg:flex lg:flex-col">
        <div className="grain absolute inset-0" />
        <div className="absolute -left-24 top-1/3 h-96 w-96 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand-300/10 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-300 to-brand-600 font-serif text-xl shadow-lg shadow-black/40">
            P
          </div>
          <div className="leading-tight">
            <p className="font-serif text-xl leading-none">Prototype</p>
            <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-brand-300/80">F&B Management</p>
          </div>
        </div>

        <div className="relative mt-auto max-w-md">
          <h1 className="font-serif text-6xl leading-[1.05] tracking-tight">
            Kelola kafe dengan <em className="text-brand-300">lebih tenang.</em>
          </h1>
          <p className="mt-5 text-base leading-relaxed text-stone-300">
            Kasir, menu, dan stok bahan baku dalam satu tempat. Setiap pesanan otomatis mengurangi stok sesuai resep.
          </p>

          <ul className="mt-10 space-y-4 text-sm text-stone-300">
            {[
              [Coffee, 'Kasir dengan pembayaran tunai & non-tunai'],
              [Package, 'Stok bahan baku terpotong otomatis'],
              [ShieldCheck, 'Pembayaran QRIS & VA via iPaymu'],
            ].map(([Icon, text]) => (
              <li key={text} className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5">
                  <Icon size={15} className="text-brand-300" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative mt-16 text-xs text-stone-500">© {new Date().getFullYear()} Prototype. All rights reserved.</p>
      </div>

      {/* form */}
      <div className="flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-sm">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-300 to-brand-700 font-serif text-xl text-white">
              P
            </div>
            <p className="font-serif text-2xl">Prototype</p>
          </div>

          <h2 className="font-serif text-5xl tracking-tight">Selamat datang</h2>
          <p className="mt-2 text-sm text-stone-500">Masuk untuk melanjutkan ke dashboard outlet.</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            {error && (
              <div className="animate-fade-up flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                {error}
              </div>
            )}

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-stone-700">Email</span>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="nama@outlet.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm outline-none transition placeholder:text-stone-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-stone-700">Password</span>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 bg-white px-4 py-3 pr-11 text-sm outline-none transition placeholder:text-stone-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-stone-400 hover:text-stone-700"
                  title={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="group mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-stone-950 px-4 py-3 text-sm font-medium text-white shadow-lg shadow-stone-950/10 transition hover:bg-stone-800 disabled:opacity-60"
            >
              {loading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <>
                  Masuk <ArrowRight size={16} className="transition group-hover:translate-x-0.5" />
                </>
              )}
            </button>
          </form>

          <div className="mt-10 rounded-xl border border-dashed border-stone-200 p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-stone-400">Akun demo</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.password);
                    setError('');
                  }}
                  className="rounded-lg border border-stone-200 px-3 py-2 text-left transition hover:border-brand-300 hover:bg-brand-50/50"
                >
                  <span className="block text-sm font-medium">{acc.label}</span>
                  <span className="block truncate text-xs text-stone-500">{acc.email}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
