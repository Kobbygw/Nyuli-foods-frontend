import React, { Suspense } from 'react';
import type { Metadata, Viewport } from 'next';
import { Inter, Manrope } from 'next/font/google';
import './globals.css';
import { ScrollRevealObserver } from '@/components/ui/ScrollRevealObserver';
import { BackendSync } from '@/components/ui/BackendSync';
import { DynamicTitleManager } from '@/components/ui/DynamicTitleManager';
import { DEFAULT_SEO_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/seo';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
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
  metadataBase: new URL(SITE_URL),
  title: {
    template: '%s | NYULI Foods',
    default: 'NYULI Foods — Ghanaian Agricultural Processing, Wholesale & Export',
  },
  description: DEFAULT_SEO_DESCRIPTION,
  keywords: [
    'NYULI Foods',
    'Ghanaian agricultural produce',
    'Ghana food processing',
    'frozen yam Ghana',
    'Pona yam export Ghana',
    'Ghana wholesale food supplier',
    'cold-chain produce delivery Ghana',
    'Ghana agricultural export',
    'shea butter export Ghana',
    'raw cashew Ghana',
  ],
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: 'NYULI Foods — Ghanaian Agricultural Processing, Wholesale & Export',
    description: DEFAULT_SEO_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NYULI Foods — Ghanaian Agricultural Processing, Wholesale & Export',
    description: DEFAULT_SEO_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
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

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': ['Organization', 'LocalBusiness'],
  name: SITE_NAME,
  alternateName: 'NYULI Foods Limited',
  url: SITE_URL,
  logo: `${SITE_URL}/icon-512.png`,
  image: `${SITE_URL}/opengraph-image`,
  description: DEFAULT_SEO_DESCRIPTION,
  email: 'sales@nyulifoods.com',
  telephone: '+233 24 450 2917',
  priceRange: '$$',
  areaServed: ['Ghana', 'United Kingdom', 'Europe', 'North America'],
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Plot 54, Aburaso — Gyabeng Street',
    postOfficeBoxNumber: 'P.O. Box NT 100',
    addressLocality: 'Kumasi',
    addressRegion: 'Ashanti Region',
    addressCountry: 'GH',
  },
  contactPoint: [
    {
      '@type': 'ContactPoint',
      contactType: 'sales',
      telephone: '+233 24 450 2917',
      email: 'sales@nyulifoods.com',
      availableLanguage: ['English'],
    },
  ],
};

const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE_NAME,
  url: SITE_URL,
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${SITE_URL}/products?q={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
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
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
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
