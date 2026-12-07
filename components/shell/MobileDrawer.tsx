'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { getBuyerCapabilities } from '@/lib/buyer-capabilities';
import { performLogout } from '@/lib/auth';
import { X, ShieldCheck, LogOut, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/ui/Logo';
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

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface NavSection {
  section: string;
  items: NavItem[];
}

export interface MobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MobileDrawer({ isOpen, onClose }: MobileDrawerProps) {
  const pathname = usePathname();
  const { user, buyers, orders } = usePlatformStore();
  const [loggingOut, setLoggingOut] = useState(false);
  const isAdmin = user.role === 'admin' && pathname.startsWith('/admin');

  // Automatically close drawer when route changes
  useEffect(() => {
    onClose();
  }, [pathname]);

  // Lock body scroll when mobile drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const pendingBuyersCount = buyers.filter(
    (b) => b.status === 'Pending Admin Approval' || Boolean(b.pendingUpgradeType)
  ).length;
  const pendingOrdersCount = orders.filter((o) => o.statusLabel === 'Pending Confirmation').length;
  const pendingProofsCount = orders.filter(
    (o) => o.paymentStatus === 'Proof Submitted' && o.statusLabel !== 'Cancelled'
  ).length;

  const currentBuyer = !isAdmin
    ? buyers.find(
        (b) => (user.buyerId && b.id === user.buyerId) || (user.email && b.email === user.email)
      )
    : undefined;
  const caps = getBuyerCapabilities(currentBuyer);

  const buyerNavSections: NavSection[] = [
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
      items: [
        { label: caps.navLabels.settings, href: '/portal/settings', icon: Settings },
      ],
    },
  ];

  const adminNavSections: NavSection[] = [
    {
      section: 'Operations',
      items: [
        { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
        {
          label: 'Orders & Shipments',
          href: '/admin/orders',
          icon: ShoppingCart,
          badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
        },
        {
          label: 'Payments & Finance',
          href: '/admin/payments',
          icon: CreditCard,
          badge: pendingProofsCount > 0 ? pendingProofsCount : undefined,
        },
        { label: 'Products / Catalog', href: '/admin/products', icon: Package },
        {
          label: 'Buyers',
          href: '/admin/buyers',
          icon: Users,
          badge: pendingBuyersCount > 0 ? pendingBuyersCount : undefined,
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

  const navSections = isAdmin ? adminNavSections : buyerNavSections;

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 lg:hidden transition-all duration-300',
        isOpen ? 'visible pointer-events-auto' : 'invisible pointer-events-none'
      )}
      aria-hidden={!isOpen}
    >
      {/* 1. Backdrop Overlay with smooth Fade transition */}
      <div
        className={cn(
          'fixed inset-0 bg-ink/60 backdrop-blur-xs transition-opacity duration-300 ease-in-out',
          isOpen ? 'opacity-100' : 'opacity-0'
        )}
        onClick={onClose}
      />

      {/* 2. Sliding Drawer Panel with smooth Slide transition */}
      <aside
        className={cn(
          'relative z-10 w-[275px] max-w-[85vw] h-full bg-white border-r border-hairline flex flex-col shadow-2xl transition-transform duration-300 ease-out will-change-transform',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="h-[70px] px-4 flex items-center justify-between border-b border-hairline shrink-0">
          <Logo variant="on-light" size="md" href={isAdmin ? '/admin/dashboard' : '/portal/dashboard'} />
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-ink-secondary hover:text-ink rounded-full hover:bg-offwhite transition-colors"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
          {navSections.map((group, groupIdx) => (
            <div key={group.section} className="space-y-1">
              <p
                className={cn(
                  'px-3 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-secondary',
                  groupIdx === 0 ? 'pt-1 pb-1.5' : 'pt-2 pb-1.5'
                )}
              >
                {group.section}
              </p>

              {group.items.map((item) => {
                const isActive =
                  pathname === item.href ||
                  (item.href !== '/portal/dashboard' &&
                    item.href !== '/admin/dashboard' &&
                    pathname.startsWith(item.href));
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => {
                      // Smoothly close drawer on navigation click
                      onClose();
                    }}
                    className={cn(
                      'flex items-center gap-3 w-full px-3 py-2.5 rounded-[3px] text-[13.5px] font-medium transition-colors',
                      isActive
                        ? 'bg-forest text-white'
                        : 'text-[#4B5751] hover:bg-offwhite hover:text-forest'
                    )}
                  >
                    <Icon className={cn('w-4 h-4 shrink-0', isActive ? 'text-white' : 'text-current')} />
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.badge !== undefined && (
                      <span
                        className={cn(
                          'px-1.5 py-0.5 rounded text-[10.5px] font-bold tabular-nums',
                          isActive ? 'bg-white/20 text-white' : 'bg-gold text-ink'
                        )}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-hairline bg-offwhite space-y-2.5 shrink-0">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-forest shrink-0" />
            <div className="min-w-0">
              <p className="text-[11.5px] font-semibold text-ink truncate">
                {isAdmin ? 'Admin Operations' : caps.tierShortLabel}
              </p>
              <p className="text-[11px] text-ink-secondary truncate">
                {user.company || user.email || 'Authenticated'}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={loggingOut}
            onClick={async () => {
              setLoggingOut(true);
              await performLogout();
            }}
            className="w-full flex items-center justify-center gap-1.5 py-2 text-[12px] font-semibold text-red-700 bg-red-50 border border-red-200/80 rounded hover:bg-red-100 transition-colors disabled:opacity-50"
          >
            {loggingOut ? <Loader2 className="w-3.5 h-3.5 animate-spin text-red-700" /> : <LogOut className="w-3.5 h-3.5" />}
            <span>{loggingOut ? 'Signing out...' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
