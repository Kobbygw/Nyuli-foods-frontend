'use client';

import React from 'react';
import Link from 'next/link';
import { usePlatformStore } from '@/lib/store';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/ui/Logo';
import { ChevronLeft, ChevronRight, ShieldCheck } from 'lucide-react';
import { isNavItemActive, usePortalNavigation } from './usePortalNavigation';

const BUYER_SKELETON_WIDTHS = ['w-24', 'w-28', 'w-20', 'w-24', 'w-28'];

export function Sidebar() {
  const sidebarCollapsed = usePlatformStore((s) => s.sidebarCollapsed);
  const toggleSidebarCollapsed = usePlatformStore((s) => s.toggleSidebarCollapsed);
  const collapsed = sidebarCollapsed;

  const {
    pathname,
    user,
    isAdmin,
    caps,
    navSections,
    isBuyerNavLoading,
    isAdminBadgesLoading,
    isFooterIdentityLoading,
  } = usePortalNavigation();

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
          className="p-1.5 text-ink-secondary hover:text-forest hover:bg-offwhite rounded transition-colors cursor-pointer"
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
      <nav
        className="flex-1 overflow-y-auto px-3 py-4 space-y-4"
        aria-busy={isBuyerNavLoading || isAdminBadgesLoading}
      >
        {isBuyerNavLoading ? (
          <div className="space-y-4" role="status" aria-label="Loading workspace navigation">
            <div className="space-y-1">
              {!collapsed && (
                <div className="px-3 pt-1 pb-2">
                  <div className="h-2.5 w-24 rounded bg-hairline/80 animate-pulse" />
                </div>
              )}
              {BUYER_SKELETON_WIDTHS.map((widthClass, idx) => (
                <div
                  key={idx}
                  className={cn(
                    'flex items-center gap-3 w-full px-3 py-2 rounded-[2px]',
                    collapsed && 'justify-center px-0 py-2.5'
                  )}
                >
                  <div className="w-4 h-4 rounded-sm bg-hairline/90 animate-pulse shrink-0" />
                  {!collapsed && (
                    <div
                      className={cn('h-3.5 rounded bg-hairline/80 animate-pulse', widthClass)}
                    />
                  )}
                </div>
              ))}
            </div>

            <div className="space-y-1">
              {!collapsed ? (
                <div className="px-3 pt-2 pb-2">
                  <div className="h-2.5 w-16 rounded bg-hairline/80 animate-pulse" />
                </div>
              ) : (
                <div className="my-2 border-t border-hairline mx-2" />
              )}
              <div
                className={cn(
                  'flex items-center gap-3 w-full px-3 py-2 rounded-[2px]',
                  collapsed && 'justify-center px-0 py-2.5'
                )}
              >
                <div className="w-4 h-4 rounded-sm bg-hairline/90 animate-pulse shrink-0" />
                {!collapsed && <div className="h-3.5 w-24 rounded bg-hairline/80 animate-pulse" />}
              </div>
            </div>
          </div>
        ) : (
          navSections.map((group, groupIdx) => (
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
                const isActive = isNavItemActive(pathname, item.href);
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
                    {!collapsed && item.badge !== undefined ? (
                      <span
                        className={cn(
                          'px-1.5 py-0.5 rounded text-[10.5px] font-bold tabular-nums',
                          isActive ? 'bg-white/20 text-white' : 'bg-gold text-ink'
                        )}
                      >
                        {item.badge}
                      </span>
                    ) : !collapsed && isAdminBadgesLoading && item.hasDynamicBadge ? (
                      <span
                        aria-hidden="true"
                        className={cn(
                          'w-5 h-4 rounded animate-pulse',
                          isActive ? 'bg-white/25' : 'bg-hairline/90'
                        )}
                      />
                    ) : null}
                  </Link>
                );
              })}
            </div>
          ))
        )}
      </nav>

      {/* Role Context Footer */}
      <div className="p-3 border-t border-hairline shrink-0">
        {!collapsed ? (
          <div className="bg-offwhite border border-hairline rounded p-2.5">
            {isBuyerNavLoading || isFooterIdentityLoading ? (
              <div className="space-y-1.5 py-0.5" aria-hidden="true">
                <div className="h-3 w-28 rounded bg-hairline/90 animate-pulse" />
                <div className="h-3 w-36 rounded bg-hairline/70 animate-pulse" />
              </div>
            ) : (
              <>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-forest truncate">
                  {isAdmin ? 'Admin Operations' : caps.tierShortLabel}
                </p>
                <p className="text-[12px] text-ink-secondary truncate mt-0.5">
                  {user.company || user.name || user.email || 'NYULI Workspace'}
                </p>
              </>
            )}
          </div>
        ) : (
          <div
            title={
              isBuyerNavLoading
                ? 'Loading workspace...'
                : isAdmin
                  ? 'Admin Operations'
                  : caps.tierShortLabel
            }
            className="w-full flex justify-center py-2 text-forest"
          >
            <ShieldCheck className={cn('w-4 h-4', isBuyerNavLoading && 'animate-pulse opacity-60')} />
          </div>
        )}
      </div>
    </aside>
  );
}
