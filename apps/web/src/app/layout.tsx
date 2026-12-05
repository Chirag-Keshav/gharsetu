import type { Metadata, Viewport } from 'next';
import { Inter, Noto_Serif_Display } from 'next/font/google';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Wordmark } from '@/components/brand-mark';
import { Header } from '@/components/header';
import { brand } from '@/lib/brand';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const serifDisplay = Noto_Serif_Display({ subsets: ['latin'], variable: '--font-serif-display', display: 'swap' });

export const metadata: Metadata = {
  title: { default: `${brand.productName} — property care and short stays`, template: `%s · ${brand.productName}` },
  description: 'Remote property maintenance and short-stay bookings across India.',
  manifest: '/manifest.webmanifest',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f4f0e8' },
    { media: '(prefers-color-scheme: dark)', color: '#0f1512' },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={`${inter.variable} ${serifDisplay.variable}`}>
      <body className="flex min-h-dvh flex-col bg-canvas text-ink antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2">
          Skip to content
        </a>
        <Header />
        <main id="main" className="flex-1">
          {children}
        </main>
        <footer className="bg-deep text-deep-ink">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-[1fr_auto] sm:px-6">
            <div className="max-w-sm">
              <Wordmark />
              <p className="mt-4 text-sm leading-relaxed text-deep-ink/75">Verified short stays across India, and a care team that looks after the homes in between.</p>
            </div>
            <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm sm:flex-col sm:items-end">
              <Link href="/search" className="text-deep-ink/80 hover:text-deep-ink">Explore stays</Link>
              <Link href="/auth?intent=owner" className="text-deep-ink/80 hover:text-deep-ink">For owners</Link>
              <Link href="/legal/terms" className="text-deep-ink/80 hover:text-deep-ink">Terms</Link>
              <Link href="/legal/privacy" className="text-deep-ink/80 hover:text-deep-ink">Privacy</Link>
            </nav>
          </div>
          <div className="border-t border-deep-ink/15">
            <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-deep-ink/65 sm:px-6">
              © {new Date().getFullYear()} {brand.legalEntityName}. Support: {brand.supportEmail}
            </p>
          </div>
        </footer>
        <script
          // App-shell-only service worker (no offline writes), SPEC §5 "PWA". Production only: dev
          // chunk names are not content-hashed, so a cache there would serve stale code.
          dangerouslySetInnerHTML={{
            __html:
              process.env.NODE_ENV === 'production'
                ? "if('serviceWorker' in navigator){addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}))}"
                : "if('serviceWorker' in navigator){navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister()));caches.keys().then(ks=>ks.forEach(k=>caches.delete(k)))}",
          }}
        />
      </body>
    </html>
  );
}
