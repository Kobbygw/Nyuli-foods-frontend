import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Guest Checkout — Order Without Signing In',
  description:
    'Complete your NYULI Foods produce order directly without creating an account. Automatic wholesale discounts, instant Paystack MoMo/Card checkout in Ghana, and email tracking code.',
  robots: { index: false, follow: false },
};

export default function GuestCheckoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
