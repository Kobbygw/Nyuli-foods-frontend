import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Produce Catalog — Specifications & Wholesale Supply',
  description:
    'Browse NYULI Foods processed Ghanaian agricultural produce, packaging formats, cold-chain storage specs, and availability for Ghana wholesale and international export.',
  alternates: { canonical: '/products' },
  openGraph: {
    title: 'Produce Catalog | NYULI Foods',
    description:
      'Explore origin-processed Ghanaian agricultural products for domestic wholesale and international export.',
    url: '/products',
  },
};

export default function ProductsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
