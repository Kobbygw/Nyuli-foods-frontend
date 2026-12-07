'use client';

import React, { useEffect, useState } from 'react';
import { Sidebar } from '@/components/shell/Sidebar';
import { Topbar } from '@/components/shell/Topbar';
import { MobileDrawer } from '@/components/shell/MobileDrawer';
import { ToastProvider } from '@/components/ui/Toast';
import { SessionGuard } from '@/components/ui/SessionGuard';
import { PortalLoader } from '@/components/ui/PortalLoader';
import { usePathname, useRouter } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { cn } from '@/lib/utils';

export default function AdminPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [routeRefreshing, setRouteRefreshing] = useState(true);
  const pathname = usePathname();
  const router = useRouter();
  const { user, sidebarCollapsed, hasSynced, syncFromBackend } = usePlatformStore();

  useEffect(() => {
    if (user?.id && user.role === 'buyer') {
      router.replace('/portal/dashboard');
    }
  }, [user?.id, user?.role, router]);

  // Trigger a fresh live backend sync on every Admin sidebar/page navigation
  useEffect(() => {
    let active = true;
    const pageHasOwnLoader =
      pathname === '/admin/payments' || pathname === '/admin/audit-logs';
    if (!pageHasOwnLoader) {
      setRouteRefreshing(true);
    } else {
      setRouteRefreshing(false);
    }
    syncFromBackend(true).finally(() => {
      if (active) setRouteRefreshing(false);
    });
    return () => {
      active = false;
    };
  }, [pathname, syncFromBackend]);

  // Silently refresh data when switching back to this browser tab
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void syncFromBackend(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [syncFromBackend]);

  const getPageTitle = (path: string): string => {
    if (path === '/admin/dashboard') return 'Operations Dashboard';
    if (path.startsWith('/admin/orders/')) return 'Manage Order & Logistics';
    if (path === '/admin/orders') return 'Order Operations Registry';
    if (path === '/admin/payments') return 'Payments & Finance Ledger';
    if (path === '/admin/products/new') return 'Add New Product';
    if (path.includes('/products/') && path.includes('/edit')) return 'Edit Product';
    if (path === '/admin/products') return 'Product & Catalog Manager';
    if (path.startsWith('/admin/buyers/')) return 'Buyer Profile & KYC';
    if (path === '/admin/buyers') return 'Buyer Directory';
    if (path === '/admin/content') return 'Corporate Content Manager';
    if (path === '/admin/audit-logs') return 'Audit Logs';
    if (path === '/admin/settings') return 'Trade Desk & Admin Settings';
    if (path === '/admin/notifications') return 'Admin Alert Center';
    return 'Admin Operations';
  };

  const getBreadcrumbs = (path: string) => {
    const crumbs = [{ label: 'Admin Portal', href: '/admin/dashboard' }];
    if (path === '/admin/dashboard') return [{ label: 'Admin Portal' }, { label: 'Dashboard' }];
    if (path === '/admin/orders') return [...crumbs, { label: 'Orders & Shipments' }];
    if (path === '/admin/payments') return [...crumbs, { label: 'Payments & Finance' }];
    if (path.startsWith('/admin/orders/')) {
      const id = path.split('/').pop();
      return [...crumbs, { label: 'Orders', href: '/admin/orders' }, { label: id || 'Manage' }];
    }
    if (path === '/admin/products') return [...crumbs, { label: 'Products' }];
    if (path === '/admin/products/new') return [...crumbs, { label: 'Products', href: '/admin/products' }, { label: 'New Product' }];
    if (path.includes('/products/') && path.includes('/edit')) return [...crumbs, { label: 'Products', href: '/admin/products' }, { label: 'Edit' }];
    if (path === '/admin/buyers') return [...crumbs, { label: 'Buyers' }];
    if (path.startsWith('/admin/buyers/')) {
      return [...crumbs, { label: 'Buyers', href: '/admin/buyers' }, { label: 'Review' }];
    }
    if (path === '/admin/content') return [...crumbs, { label: 'Content Manager' }];
    if (path === '/admin/audit-logs') return [...crumbs, { label: 'Audit Logs' }];
    if (path === '/admin/settings') return [...crumbs, { label: 'Settings' }];
    return crumbs;
  };

  return (
    <ToastProvider>
      <SessionGuard />
      <div className="min-h-screen flex bg-offwhite text-ink w-full max-w-full overflow-x-clip">
        <Sidebar />
        <MobileDrawer
          isOpen={mobileDrawerOpen}
          onClose={() => setMobileDrawerOpen(false)}
        />
        <div
          className={cn(
            'flex-1 flex flex-col min-w-0 w-full max-w-full overflow-x-clip transition-all duration-300 ease-in-out',
            sidebarCollapsed ? 'lg:ml-[72px]' : 'lg:ml-[240px]'
          )}
        >
          <Topbar
            pageTitle={getPageTitle(pathname)}
            breadcrumbs={getBreadcrumbs(pathname)}
            onOpenMobileMenu={() => setMobileDrawerOpen(true)}
          />
          <main className="flex-1 p-3.5 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto overflow-x-clip">
            {hasSynced && !routeRefreshing ? children : <PortalLoader />}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
