import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import HomePageClient from '@/components/public/HomePageClient';
import {
  DEFAULT_SEO_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  fetchPublicProductsForSEO,
  fetchPublicSiteContentForSEO,
} from '@/lib/seo';
import { transformProduct } from '@/lib/transformers';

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

async function HomePageLoader() {
  const [rawProducts, initialSiteContent] = await Promise.all([
    fetchPublicProductsForSEO(),
    fetchPublicSiteContentForSEO(),
  ]);
  const initialProducts = rawProducts.map(transformProduct);
  return (
    <HomePageClient
      initialProducts={initialProducts}
      initialSiteContent={initialSiteContent}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomePageClient />}>
      <HomePageLoader />
    </Suspense>
  );
}
