import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'About Us — Origin Agricultural Processing in Ghana',
  description:
    'Learn how NYULI Foods connects Ghanaian smallholder agriculture to domestic food businesses and global import markets through modern processing and cold-chain logistics.',
  alternates: { canonical: '/about' },
  openGraph: {
    title: 'About NYULI Foods',
    description:
      'Ghanaian agricultural processing, cold-chain wholesale distribution, and international food export.',
    url: '/about',
  },
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
