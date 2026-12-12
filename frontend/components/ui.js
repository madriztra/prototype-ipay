'use client';

import { useEffect } from 'react';
import { X, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

export function PageHeader({ title, description, children }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between lg:mb-8">
      <div>
        <h1 className="font-serif text-4xl tracking-tight sm:text-[44px] sm:leading-none">{title}</h1>
        {description && <p className="mt-2 text-sm text-stone-500">{description}</p>}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  );
}

export function Card({ title, action, className = '', children }) {
  return (
    <section
      className={`rounded-2xl border border-stone-200 bg-white shadow-[0_1px_3px_rgba(41,26,15,0.05)] ${className}`}
    >
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-4">
          <h2 className="text-sm font-semibold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const buttonStyles = {
  primary: 'bg-stone-950 text-white shadow-sm hover:bg-stone-800',
  brand: 'bg-brand-700 text-white shadow-sm hover:bg-brand-600',
  secondary: 'border border-stone-200 bg-white text-stone-700 hover:bg-stone-50',
  danger: 'bg-rose-600 text-white hover:bg-rose-700',
  ghost: 'text-stone-500 hover:bg-stone-100 hover:text-stone-900',
};

export function Button({ variant = 'primary', loading, className = '', children, ...props }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${buttonStyles[variant]} ${className}`}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <Loader2 size={15} className="animate-spin" />}
      {children}
    </button>
  );
}

const badgeStyles = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  brand: 'bg-brand-50 text-brand-700 ring-brand-600/20',
  red: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  amber: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  gray: 'bg-stone-100 text-stone-600 ring-stone-500/20',
};

export function Badge({ color = 'gray', children }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${badgeStyles[color]}`}
    >
      {children}
    </span>
  );
}

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-stone-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
    </label>
  );
}

export const inputClass =
  'w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm outline-none transition placeholder:text-stone-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-100';

export function Modal({ open, title, onClose, children, width = 'max-w-lg' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-stone-950/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className={`animate-fade-up relative w-full ${width} rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl`}>
        <div className="flex items-center justify-between border-b border-stone-100 px-6 py-4">
          <h3 className="font-semibold">{title}</h3>
          <button onClick={onClose} className="rounded-md p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700">
            <X size={18} />
          </button>
        </div>
        <div className="scrollbar-thin max-h-[80vh] overflow-y-auto p-6">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, title, message, onCancel, onConfirm, loading }) {
  return (
    <Modal open={open} title={title} onClose={onCancel} width="max-w-sm">
      <p className="text-sm text-stone-600">{message}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel}>
          Batal
        </Button>
        <Button variant="danger" onClick={onConfirm} loading={loading}>
          Hapus
        </Button>
      </div>
    </Modal>
  );
}

export function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast]);

  if (!toast) return null;
  const success = toast.type !== 'error';

  return (
    <div className="animate-fade-up fixed inset-x-4 bottom-4 z-[60] flex items-start gap-3 rounded-xl border border-stone-200 bg-white p-4 shadow-xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:max-w-sm">
      {success ? (
        <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" />
      ) : (
        <AlertCircle size={18} className="mt-0.5 shrink-0 text-rose-600" />
      )}
      <p className="flex-1 text-sm text-stone-700">{toast.message}</p>
      <button onClick={onClose} className="text-stone-400 hover:text-stone-700">
        <X size={16} />
      </button>
    </div>
  );
}

export function Loading() {
  return (
    <div className="flex items-center justify-center py-20 text-stone-400">
      <Loader2 size={22} className="animate-spin" />
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      {Icon && (
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-stone-100 text-stone-400">
          <Icon size={20} />
        </div>
      )}
      <p className="text-sm font-medium text-stone-700">{title}</p>
      {description && <p className="mt-2 text-sm text-stone-500">{description}</p>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <AlertCircle size={18} className="mt-0.5 text-rose-600" />
        <div className="flex-1">
          <p className="text-sm font-medium text-rose-800">Gagal memuat data</p>
          <p className="mt-0.5 text-sm text-rose-700">{message}</p>
        </div>
        {onRetry && (
          <Button variant="secondary" onClick={onRetry}>
            Coba lagi
          </Button>
        )}
      </div>
    </div>
  );
}
