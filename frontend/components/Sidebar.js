'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, ShoppingCart, UtensilsCrossed, Package, Menu, X } from 'lucide-react';

const links = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/cashier', label: 'Kasir', icon: ShoppingCart },
  { href: '/menus', label: 'Menu', icon: UtensilsCrossed },
  { href: '/ingredients', label: 'Bahan Baku', icon: Package },
];

function Logo() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-sm font-semibold text-white shadow-lg shadow-brand-900/30">
        P
      </div>
      <div className="leading-tight">
        <p className="text-sm font-semibold text-white">Prototype</p>
        <p className="text-xs text-zinc-400">F&B Management</p>
      </div>
    </div>
  );
}

export default function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // tutup sidebar mobile setiap pindah halaman
  useEffect(() => setOpen(false), [pathname]);

  return (
    <>
      {/* top bar mobile */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-zinc-800 bg-zinc-950 px-4 lg:hidden">
        <Logo />
        <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-zinc-300 hover:bg-white/10">
          <Menu size={20} />
        </button>
      </header>

      {open && <div className="fixed inset-0 z-40 bg-zinc-950/50 lg:hidden" onClick={() => setOpen(false)} />}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-zinc-950 transition-transform duration-200 lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Logo />
          <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 lg:hidden">
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 pt-4">
          <p className="px-3 pb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">Menu Utama</p>
          {links.map(({ href, label, icon: Icon }) => {
            const active =
              href === '/'
                ? pathname === '/'
                : pathname.startsWith(href) || (href === '/cashier' && pathname.startsWith('/payment'));
            return (
              <Link
                key={href}
                href={href}
                className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                  active ? 'bg-white/10 font-medium text-white' : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-100'
                }`}
              >
                {active && <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-brand-500" />}
                <Icon size={17} strokeWidth={active ? 2.2 : 1.8} className={active ? 'text-brand-200' : ''} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3">
          <div className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/5 px-3 py-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
              AD
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-medium text-white">Admin</p>
              <p className="flex items-center gap-1.5 text-xs text-zinc-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Outlet Pusat
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
