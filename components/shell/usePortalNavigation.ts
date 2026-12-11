'use client';

import { useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { getBuyerCapabilities } from '@/lib/buyer-capabilities';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Truck,
  FileText,
  Settings,
  Users,
  Globe,
  ScrollText,
  CreditCard,
} from 'lucide-react';

export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  hasDynamicBadge?: boolean;
}

export interface NavSection {
  section: string;
  items: NavItem[];
}

export function isNavItemActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  if (href === '/portal/dashboard' || href === '/admin/dashboard') return false;
  return pathname.startsWith(`${href}/`);
}

export function usePortalNavigation() {
  const pathname = usePathname() || '';
  const user = usePlatformStore((s) => s.user);
  const buyers = usePlatformStore((s) => s.buyers);
  const orders = usePlatformStore((s) => s.orders);
  const hasSynced = usePlatformStore((s) => s.hasSynced);

  // Derive admin context deterministically from route first so hydration never flashes Buyer nav on /admin/*
  const isAdmin = pathname.startsWith('/admin') || (!pathname.startsWith('/portal') && user.role === 'admin');

  const currentBuyer = useMemo(() => {
    if (isAdmin) return undefined;
    const lowerEmail = (user.email || '').trim().toLowerCase();
    return buyers.find(
      (b) =>
        (user.buyerId && b.id === user.buyerId) ||
        (lowerEmail && (b.email || '').trim().toLowerCase() === lowerEmail)
    );
  }, [isAdmin, buyers, user.buyerId, user.email]);

  const caps = useMemo(() => getBuyerCapabilities(currentBuyer), [currentBuyer]);

  const { pendingBuyersCount, pendingOrdersCount, pendingProofsCount } = useMemo(() => {
    if (!isAdmin) {
      return { pendingBuyersCount: 0, pendingOrdersCount: 0, pendingProofsCount: 0 };
    }
    return {
      pendingBuyersCount: buyers.filter(
        (b) => b.status === 'Pending Admin Approval' || Boolean(b.pendingUpgradeType)
      ).length,
      pendingOrdersCount: orders.filter((o) => o.statusLabel === 'Pending Confirmation').length,
      pendingProofsCount: orders.filter(
        (o) => o.paymentStatus === 'Proof Submitted' && o.statusLabel !== 'Cancelled'
      ).length,
    };
  }, [isAdmin, buyers, orders]);

  const navSections = useMemo<NavSection[]>(() => {
    if (isAdmin) {
      return [
        {
          section: 'Operations',
          items: [
            { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
            {
              label: 'Orders & Shipments',
              href: '/admin/orders',
              icon: ShoppingCart,
              badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
              hasDynamicBadge: true,
            },
            {
              label: 'Payments & Finance',
              href: '/admin/payments',
              icon: CreditCard,
              badge: pendingProofsCount > 0 ? pendingProofsCount : undefined,
              hasDynamicBadge: true,
            },
            { label: 'Products / Catalog', href: '/admin/products', icon: Package },
            {
              label: 'Buyers',
              href: '/admin/buyers',
              icon: Users,
              badge: pendingBuyersCount > 0 ? pendingBuyersCount : undefined,
              hasDynamicBadge: true,
            },
          ],
        },
        {
          section: 'Website & System',
          items: [
            { label: 'Content Management', href: '/admin/content', icon: Globe },
            { label: 'Audit Logs', href: '/admin/audit-logs', icon: ScrollText },
            { label: 'Settings', href: '/admin/settings', icon: Settings },
          ],
        },
      ];
    }

    return [
      {
        section: caps.navSectionLabel,
        items: [
          { label: caps.navLabels.dashboard, href: '/portal/dashboard', icon: LayoutDashboard },
          { label: caps.navLabels.catalog, href: '/portal/catalog', icon: Package },
          { label: caps.navLabels.orders, href: '/portal/orders', icon: ShoppingCart },
          { label: caps.navLabels.shipments, href: '/portal/shipments', icon: Truck },
          { label: caps.navLabels.documents, href: '/portal/documents', icon: FileText },
        ],
      },
      {
        section: 'Account',
        items: [{ label: caps.navLabels.settings, href: '/portal/settings', icon: Settings }],
      },
    ];
  }, [isAdmin, caps, pendingOrdersCount, pendingProofsCount, pendingBuyersCount]);

  // Initial-load-only skeleton flags (never re-trigger during normal route navigation)
  const isBuyerNavLoading = !isAdmin && !hasSynced && !currentBuyer;
  const isAdminBadgesLoading = isAdmin && !hasSynced;
  const isFooterIdentityLoading =
    !hasSynced && !user.company && !user.name && !user.email;

  return {
    pathname,
    user,
    isAdmin,
    caps,
    navSections,
    isBuyerNavLoading,
    isAdminBadgesLoading,
    isFooterIdentityLoading,
  };
}
