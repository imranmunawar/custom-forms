import type { Metadata } from 'next';
import Link from 'next/link';
import { Inter } from 'next/font/google';
import { SiteNav } from '@/components/layout/SiteNav';
import './globals.css';

const inter = Inter({ subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  title: 'Wurqi Custom Forms',
  description: 'Metadata-driven form builder and runtime',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={inter.className}>
      <body className="min-h-screen flex flex-col">
        <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <Link href="/" className="flex items-center gap-2 text-slate-900 no-underline">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white shadow-sm"
                aria-hidden
              >
                W
              </span>
              <span className="hidden font-semibold sm:inline">Wurqi · Custom Forms</span>
            </Link>
            <SiteNav />
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-slate-200/80 bg-white">
          <div className="mx-auto max-w-[1600px] px-4 py-4 text-center text-xs text-slate-500 sm:px-6">
            Custom fields &amp; forms · Demo mode with in-memory storage
          </div>
        </footer>
      </body>
    </html>
  );
}