import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Track Your Order — Live Delivery & Cold-Chain Status',
  description:
    'Track your NYULI Foods produce order live using the tracking code sent to your email — no account or login required.',
  alternates: { canonical: '/track' },
};

export default function TrackOrderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
