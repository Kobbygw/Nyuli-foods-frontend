'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';

export function getBaseTitleForPath(
  pathname: string,
  store?: {
    products?: { id: string; name: string; category?: string }[];
    orders?: { id: string }[];
    buyers?: { id: string; company?: string; contact?: string }[];
  }
): string {
  if (!pathname || pathname === '/') {
    return 'NYULI Foods — Ghanaian Agricultural Processing & Export';
  }

  // 1. Public Marketing Pages
  if (pathname === '/about') {
    return 'About Us — Agrarian Heritage & Processing | NYULI Foods';
  }
  if (pathname === '/products') {
    return 'Produce Catalog — Specifications & Wholesale Supply | NYULI Foods';
  }
  if (pathname.startsWith('/products/')) {
    const id = decodeURIComponent(pathname.replace('/products/', '').split('/')[0]);
    const prod = store?.products?.find((p) => p.id === id);
    return prod
      ? `${prod.name}${prod.category ? ` — ${prod.category}` : ''} | NYULI Foods`
      : '';
  }
  if (pathname === '/sustainability') {
    return 'Agricultural Sustainability & Community Impact | NYULI Foods';
  }
  if (pathname === '/food-safety') {
    return 'Food Safety & QA Compliance Register | NYULI Foods';
  }
  if (pathname === '/contact') {
    return 'Export Quotations & Trade Desk Inquiries | NYULI Foods';
  }

  // 2. Authentication & Account Setup
  if (pathname === '/login') {
    return 'Sign In — B2B Trade & Buyer Portal | NYULI Foods';
  }
  if (pathname === '/register') {
    return 'Register as Verified Buyer | NYULI Foods';
  }
  if (pathname === '/forgot-password') {
    return 'Forgot Password | NYULI Foods';
  }
  if (pathname === '/reset-password') {
    return 'Reset Password | NYULI Foods';
  }
  if (pathname === '/pending-approval') {
    return 'Account Pending Verification | NYULI Foods';
  }
  if (pathname === '/verify-email') {
    return 'Verify Email Address | NYULI Foods';
  }
  if (pathname.startsWith('/invite/accept')) {
    return 'Admin Account Onboarding | NYULI Foods';
  }

  // 3. Buyer Portal Routes
  if (pathname === '/portal/dashboard') {
    return 'Buyer Dashboard | NYULI Foods';
  }
  if (pathname.startsWith('/portal/catalog/')) {
    const id = pathname.replace('/portal/catalog/', '').split('/')[0];
    const prod = store?.products?.find((p) => p.id === id);
    return prod ? `${prod.name} — Wholesale Catalog | NYULI Foods` : 'Produce Details — Wholesale Catalog | NYULI Foods';
  }
  if (pathname === '/portal/catalog') {
    return 'Wholesale Catalog — Buyer Portal | NYULI Foods';
  }
  if (pathname === '/portal/checkout') {
    return 'Checkout & Order Submission | NYULI Foods';
  }
  if (pathname.startsWith('/portal/order-confirmation/')) {
    const id = pathname.replace('/portal/order-confirmation/', '').split('/')[0];
    return `Order ${id} Confirmed | NYULI Foods`;
  }
  if (pathname.startsWith('/portal/orders/')) {
    const id = pathname.replace('/portal/orders/', '').split('/')[0];
    return `Order ${id} Tracking | NYULI Foods`;
  }
  if (pathname === '/portal/orders') {
    return 'My Orders — Consignment Ledger | NYULI Foods';
  }
  if (pathname === '/portal/shipments') {
    return 'Active Reefer Shipments | NYULI Foods';
  }
  if (pathname === '/portal/documents') {
    return 'Document Vault & Certificates | NYULI Foods';
  }
  if (pathname === '/portal/notifications') {
    return 'Notification Center | NYULI Foods';
  }
  if (pathname === '/portal/settings') {
    return 'Account & Company Settings | NYULI Foods';
  }

  // 4. Admin Console Routes
  if (pathname === '/admin/dashboard') {
    return 'Executive Dashboard — Admin | NYULI Foods';
  }
  if (pathname.startsWith('/admin/products/') && pathname.endsWith('/edit')) {
    const id = pathname.replace('/admin/products/', '').replace('/edit', '').split('/')[0];
    const prod = store?.products?.find((p) => p.id === id);
    return prod ? `Edit ${prod.name} — Admin | NYULI Foods` : 'Edit Produce SKU — Admin | NYULI Foods';
  }
  if (pathname === '/admin/products/new') {
    return 'Create New Produce SKU — Admin | NYULI Foods';
  }
  if (pathname === '/admin/products') {
    return 'Produce SKU Catalog — Admin | NYULI Foods';
  }
  if (pathname.startsWith('/admin/orders/')) {
    const id = pathname.replace('/admin/orders/', '').split('/')[0];
    return `Order ${id} Logistics & Reefer Sealing — Admin | NYULI Foods`;
  }
  if (pathname === '/admin/orders') {
    return 'Trade Orders & Export Ledger — Admin | NYULI Foods';
  }
  if (pathname === '/admin/payments') {
    return 'Payments & Finance Ledger — Admin | NYULI Foods';
  }
  if (pathname === '/admin/audit-logs') {
    return 'Audit Logs — Admin | NYULI Foods';
  }
  if (pathname.startsWith('/admin/buyers/')) {
    const id = pathname.replace('/admin/buyers/', '').split('/')[0];
    const buyer = store?.buyers?.find((b) => b.id === id);
    const buyerName = buyer?.company || buyer?.contact;
    return buyerName ? `${buyerName} Profile & KYC — Admin | NYULI Foods` : 'Buyer Profile & KYC — Admin | NYULI Foods';
  }
  if (pathname === '/admin/buyers') {
    return 'Verified Buyer Directory — Admin | NYULI Foods';
  }
  if (pathname === '/admin/content') {
    return 'Website Content Management — Admin | NYULI Foods';
  }
  if (pathname === '/admin/notifications') {
    return 'System Notifications — Admin | NYULI Foods';
  }
  if (pathname === '/admin/settings') {
    return 'Settings & Infrastructure Health — Admin | NYULI Foods';
  }

  // Fallbacks by section
  if (pathname.startsWith('/portal')) {
    return 'Buyer Portal | NYULI Foods';
  }
  if (pathname.startsWith('/admin')) {
    return 'Admin Console | NYULI Foods';
  }

  return 'NYULI Foods — Ghanaian Agricultural Processing & Export';
}

export function DynamicTitleManager() {
  const pathname = usePathname();
  const { products, orders, buyers, notifications, user } = usePlatformStore();

  useEffect(() => {
    if (typeof document === 'undefined') return;

    const baseTitle = getBaseTitleForPath(pathname, { products, orders, buyers });
    if (!baseTitle) return;

    // Prepend unread count badge for authenticated portals if > 0
    const myNotifs = (notifications || []).filter((n) => n.role === user?.role);
    const unreadCount = myNotifs.filter((n) => !n.read).length;

    const finalTitle =
      unreadCount > 0 && (pathname.startsWith('/portal') || pathname.startsWith('/admin'))
        ? `(${unreadCount}) ${baseTitle}`
        : baseTitle;

    document.title = finalTitle;
  }, [pathname, products, orders, buyers, notifications, user]);

  return null;
}
