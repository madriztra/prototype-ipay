'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, ShoppingCart, UtensilsCrossed, Package, Menu, X, LogOut, ReceiptText, History } from 'lucide-react';
import { useAuth } from './AuthGuard';

const groups = [
  {
    title: 'Operasional',
    links: [
      { href: '/', label: 'Dashboard', icon: LayoutDashboard },
      { href: '/cashier', label: 'Kasir', icon: ShoppingCart },
      { href: '/transactions', label: 'Transaksi', icon: ReceiptText },
    ],
  },
  {
    title: 'Inventori',
    links: [
      { href: '/menus', label: 'Menu', icon: UtensilsCrossed },
      { href: '/ingredients', label: 'Bahan Baku', icon: Package },
      { href: '/stock-history', label: 'Riwayat Stok', icon: History },
    ],
  },
];

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-300 to-brand-600 font-serif text-lg text-white shadow-lg shadow-black/40">
        P
      </div>
      <div className="leading-tight">
        <p className="font-serif text-lg leading-none text-white">Prototype</p>
        <p className="mt-0.5 text-[11px] uppercase tracking-[0.14em] text-brand-300/80">F&B Management</p>
      </div>
    </div>
  );
}

export default function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const initials = user.name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  // tutup sidebar mobile setiap pindah halaman
  useEffect(() => setOpen(false), [pathname]);

  return (
    <>
      {/* top bar mobile */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-stone-800 bg-[#0d0b0a] px-4 lg:hidden">
        <Logo />
        <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-stone-300 hover:bg-white/10">
          <Menu size={20} />
        </button>
      </header>

      {open && <div className="fixed inset-0 z-40 bg-[#0d0b0a]/50 lg:hidden" onClick={() => setOpen(false)} />}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#0d0b0a] transition-transform duration-200 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Logo />
          <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-stone-400 hover:bg-white/10 lg:hidden">
            <X size={18} />
          </button>
        </div>

        <nav className="scrollbar-thin flex-1 space-y-6 overflow-y-auto px-3 pt-4">
          {groups.map((group) => (
            <div key={group.title} className="space-y-1">
              <p className="px-3 pb-2 text-[11px] font-medium uppercase tracking-wider text-stone-500">{group.title}</p>
              {group.links.map(({ href, label, icon: Icon }) => {
                const active =
                  href === '/'
                    ? pathname === '/'
                    : pathname.startsWith(href) || (href === '/cashier' && pathname.startsWith('/payment'));
                return (
                  <Link
                    key={href}
                    href={href}
                    className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                      active ? 'bg-white/10 font-medium text-white' : 'text-stone-400 hover:bg-white/5 hover:text-stone-100'
                    }`}
                  >
                    {active && <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-brand-500" />}
                    <Icon size={17} strokeWidth={active ? 2.2 : 1.8} className={active ? 'text-brand-300' : ''} />
                    {label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-3">
          <div className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/5 px-3 py-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-200 to-brand-500 text-xs font-semibold text-brand-900">
              {initials}
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-medium text-white">{user.name}</p>
              <p className="flex items-center gap-1.5 text-xs capitalize text-stone-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> {user.role}
              </p>
            </div>
            <button
              onClick={logout}
              title="Keluar"
              className="rounded-lg p-2 text-stone-400 transition hover:bg-white/10 hover:text-white"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
