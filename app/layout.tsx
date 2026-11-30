import React, { Suspense } from 'react';
import type { Metadata, Viewport } from 'next';
import { Inter, Manrope } from 'next/font/google';
import './globals.css';
import { ScrollRevealObserver } from '@/components/ui/ScrollRevealObserver';
import { BackendSync } from '@/components/ui/BackendSync';
import { DynamicTitleManager } from '@/components/ui/DynamicTitleManager';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#004B2B',
};

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
  display: 'swap',
});

const manrope = Manrope({
  variable: '--font-manrope',
  subsets: ['latin'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    template: '%s | NYULI Foods',
    default: 'NYULI Foods — Ghanaian Agricultural Processing & Export',
  },
  description:
    'NYULI Foods connects Ghanaian agricultural potential with international food markets through high-grade processing, cold-chain logistics, and verified export documentation.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.png', type: 'image/png', sizes: '32x32' },
    ],
    apple: [
      { url: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${manrope.variable} scroll-smooth`}
    >
      <body className="min-h-screen bg-offwhite text-ink">
        <Suspense fallback={null}>
          <DynamicTitleManager />
          <ScrollRevealObserver />
          <BackendSync />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
