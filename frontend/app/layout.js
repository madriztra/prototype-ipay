import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import Sidebar from '@/components/Sidebar';
import './globals.css';

export const metadata = {
  title: 'Prototype — F&B Management',
  description: 'Manajemen menu, kasir, dan stok bahan baku untuk bisnis F&B',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="font-sans">
        <Sidebar />
        <main className="min-h-screen pt-14 lg:pl-64 lg:pt-0">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</div>
        </main>
      </body>
    </html>
  );
}
