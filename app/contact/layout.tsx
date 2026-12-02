import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Contact & Wholesale / Export Quotations',
  description:
    'Contact NYULI Foods for Ghana domestic wholesale orders, international export quotations, custom processing inquiries, and commercial partnership support.',
  alternates: { canonical: '/contact' },
  openGraph: {
    title: 'Contact NYULI Foods — Quotations & Support',
    description:
      'Request wholesale or export pricing and connect with the NYULI Foods operations team in Ghana.',
    url: '/contact',
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
