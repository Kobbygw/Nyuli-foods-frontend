import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Sustainability & Smallholder Partnerships',
  description:
    'Discover NYULI Foods commitment to fair farm-gate sourcing, post-harvest loss reduction, and sustainable agricultural processing across Ghana.',
  alternates: { canonical: '/sustainability' },
  openGraph: {
    title: 'Sustainability & Farmer Partnerships | NYULI Foods',
    description:
      'Fair sourcing, reduced post-harvest spoilage, and community-rooted agricultural processing in Ghana.',
    url: '/sustainability',
  },
};

export default function SustainabilityLayout({ children }: { children: React.ReactNode }) {
  return children;
}
