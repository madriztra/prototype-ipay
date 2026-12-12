import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import AuthGuard from '@/components/AuthGuard';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import './globals.css';

export const metadata = {
  title: 'Prototype — F&B Management',
  description: 'Manajemen menu, kasir, dan stok bahan baku untuk bisnis F&B',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="font-sans">
        <AuthGuard>{children}</AuthGuard>
      </body>
    </html>
  );
}
