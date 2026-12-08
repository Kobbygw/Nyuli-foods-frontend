'use client';

import React, { useEffect, useState } from 'react';
import { Sidebar } from '@/components/shell/Sidebar';
import { Topbar } from '@/components/shell/Topbar';
import { MobileDrawer } from '@/components/shell/MobileDrawer';
import { ToastProvider } from '@/components/ui/Toast';
import { SessionGuard } from '@/components/ui/SessionGuard';
import { EmailVerificationBanner } from '@/components/ui/EmailVerificationBanner';
import { PortalLoader } from '@/components/ui/PortalLoader';
import { usePathname, useRouter } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { cn } from '@/lib/utils';

export default function BuyerPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const userId = usePlatformStore((s) => s.user?.id);
  const userRole = usePlatformStore((s) => s.user?.role);
  const sidebarCollapsed = usePlatformStore((s) => s.sidebarCollapsed);
  const hasSynced = usePlatformStore((s) => s.hasSynced);
  const syncFromBackend = usePlatformStore((s) => s.syncFromBackend);

  useEffect(() => {
    if (userId && userRole === 'admin') {
      router.replace('/admin/dashboard');
    }
  }, [userId, userRole, router]);

  // Background-refresh store on route changes without unmounting children (respects sync cooldown)
  useEffect(() => {
    void syncFromBackend(false);
  }, [pathname, syncFromBackend]);

  // Silently refresh data when switching back to this browser tab
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void syncFromBackend(false);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [syncFromBackend]);

  const getPageTitle = (path: string): string => {
    if (path === '/portal/dashboard') return 'Dashboard';
    if (path.startsWith('/portal/catalog/')) return 'Product Details';
    if (path === '/portal/catalog') return 'Product Catalog';
    if (path === '/portal/checkout') return 'Order Submission & Checkout';
    if (path.startsWith('/portal/order-confirmation')) return 'Order Confirmation';
    if (path.startsWith('/portal/orders/')) return 'Consignment Tracking';
    if (path === '/portal/orders') return 'My Orders';
    if (path === '/portal/shipments') return 'Active Shipments';
    if (path === '/portal/documents') return 'My Document Vault';
    if (path === '/portal/settings') return 'Account & Company Settings';
    if (path === '/portal/notifications') return 'Notification Center';
    return 'Buyer Portal';
  };

  const getBreadcrumbs = (path: string) => {
    const crumbs = [{ label: 'Buyer Portal', href: '/portal/dashboard' }];
    if (path === '/portal/dashboard') return [{ label: 'Buyer Portal' }, { label: 'Dashboard' }];
    if (path === '/portal/catalog') return [...crumbs, { label: 'Product Catalog' }];
    if (path.startsWith('/portal/catalog/')) {
      return [...crumbs, { label: 'Catalog', href: '/portal/catalog' }, { label: 'Product Details' }];
    }
    if (path === '/portal/checkout') {
      return [...crumbs, { label: 'Catalog', href: '/portal/catalog' }, { label: 'Checkout' }];
    }
    if (path.startsWith('/portal/orders/')) {
      const id = path.split('/').pop();
      return [...crumbs, { label: 'Orders', href: '/portal/orders' }, { label: id || 'Order' }];
    }
    if (path === '/portal/orders') return [...crumbs, { label: 'My Orders' }];
    if (path === '/portal/shipments') return [...crumbs, { label: 'Active Shipments' }];
    if (path === '/portal/documents') return [...crumbs, { label: 'Documents' }];
    if (path === '/portal/settings') return [...crumbs, { label: 'Settings' }];
    if (path === '/portal/notifications') return [...crumbs, { label: 'Notifications' }];
    if (path.startsWith('/portal/order-confirmation')) {
      return [...crumbs, { label: 'Orders', href: '/portal/orders' }, { label: 'Confirmation' }];
    }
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
            {hasSynced ? (
              <>
                <EmailVerificationBanner />
                {children}
              </>
            ) : (
              <PortalLoader />
            )}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
