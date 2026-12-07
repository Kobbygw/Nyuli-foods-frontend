'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { getBuyerCapabilities } from '@/lib/buyer-capabilities';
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
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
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

export function Sidebar() {
  const pathname = usePathname();
  const { user, buyers, orders, sidebarCollapsed, toggleSidebarCollapsed } = usePlatformStore();
  const collapsed = sidebarCollapsed;

  const isAdmin = user.role === 'admin' && pathname.startsWith('/admin');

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
    <aside
      className={cn(
        'hidden lg:flex flex-col fixed inset-y-0 left-0 z-30 bg-white border-r border-hairline transition-all duration-300 ease-in-out',
        collapsed ? 'w-[72px]' : 'w-[240px]'
      )}
    >
      {/* Brand Header */}
      <div
        className={cn(
          'h-[72px] flex items-center border-b border-hairline shrink-0 transition-all duration-300',
          collapsed ? 'justify-center px-1 flex-col gap-1' : 'justify-between px-3.5'
        )}
      >
        <Logo
          variant="on-light"
          size={collapsed ? 'sm' : 'md'}
          href={isAdmin ? '/admin/dashboard' : '/portal/dashboard'}
        />
        <button
          type="button"
          onClick={toggleSidebarCollapsed}
          className="p-1.5 text-ink-secondary hover:text-forest hover:bg-offwhite rounded transition-colors"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Nav List */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
        {navSections.map((group, groupIdx) => (
          <div key={group.section} className="space-y-1">
            {!collapsed ? (
              <p
                className={cn(
                  'px-3 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-ink-secondary',
                  groupIdx === 0 ? 'pt-1 pb-1.5' : 'pt-2 pb-1.5'
                )}
              >
                {group.section}
              </p>
            ) : (
              groupIdx > 0 && <div className="my-2 border-t border-hairline mx-2" />
            )}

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
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    'flex items-center gap-3 w-full px-3 py-2 rounded-[2px] text-[13.5px] font-medium transition-colors',
                    collapsed && 'justify-center px-0 py-2.5',
                    isActive
                      ? 'bg-forest text-white'
                      : 'text-[#4B5751] hover:bg-offwhite hover:text-forest'
                  )}
                >
                  <Icon className={cn('w-4 h-4 shrink-0', isActive ? 'text-white' : 'text-current')} />
                  {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                  {!collapsed && item.badge !== undefined && (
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

      {/* Role Context Footer */}
      <div className="p-3 border-t border-hairline shrink-0">
        {!collapsed ? (
          <div className="bg-offwhite border border-hairline rounded p-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-forest truncate">
              {isAdmin ? 'Admin Operations' : caps.tierShortLabel}
            </p>
            <p className="text-[12px] text-ink-secondary truncate mt-0.5">
              {user.company || user.name || user.email || 'NYULI Workspace'}
            </p>
          </div>
        ) : (
          <div
            title={isAdmin ? 'Admin Operations' : caps.tierShortLabel}
            className="w-full flex justify-center py-2 text-forest"
          >
            <ShieldCheck className="w-4 h-4" />
          </div>
        )}
      </div>
    </aside>
  );
}
