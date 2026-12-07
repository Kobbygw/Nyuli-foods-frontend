import React from 'react';
import type { Metadata } from 'next';
import HomePageClient from '@/components/public/HomePageClient';
import { DEFAULT_SEO_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'NYULI Foods — Ghanaian Agricultural Processing, Wholesale & Export',
  description: DEFAULT_SEO_DESCRIPTION,
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    url: SITE_URL,
    siteName: SITE_NAME,
    title: 'NYULI Foods — Ghanaian Agricultural Processing, Wholesale & Export',
    description: DEFAULT_SEO_DESCRIPTION,
  },
};

export default function HomePage() {
  return <HomePageClient />;
}
