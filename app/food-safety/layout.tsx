import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Food Safety, Cold-Chain & Quality Assurance',
  description:
    'Review NYULI Foods hygiene protocols, cold-chain handling standards, phytosanitary documentation, and regulatory compliance roadmap for domestic and export trade.',
  alternates: { canonical: '/food-safety' },
  openGraph: {
    title: 'Food Safety & Quality Assurance | NYULI Foods',
    description:
      'Structured food safety, temperature-controlled handling, and trade compliance from Ghana.',
    url: '/food-safety',
  },
};

export default function FoodSafetyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
