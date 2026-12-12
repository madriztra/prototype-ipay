'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { api, getToken, clearToken } from '@/lib/api';
import Sidebar from './Sidebar';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export default function AuthGuard({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const isLoginPage = pathname === '/login';

  useEffect(() => {
    if (isLoginPage) {
      setChecking(false);
      return;
    }
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    // validasi token ke backend sekaligus ambil data user
    api('/auth/me')
      .then(({ user }) => setUser(user))
      .catch(() => router.replace('/login'))
      .finally(() => setChecking(false));
  }, [isLoginPage, router]);

  function logout() {
    clearToken();
    setUser(null);
    router.replace('/login');
  }

  if (isLoginPage) {
    return <AuthContext.Provider value={{ user, setUser, logout }}>{children}</AuthContext.Provider>;
  }

  if (checking || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 size={24} className="animate-spin text-stone-300" />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, setUser, logout }}>
      <Sidebar />
      <main className="min-h-screen pt-14 lg:pl-64 lg:pt-0">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</div>
      </main>
    </AuthContext.Provider>
  );
}
