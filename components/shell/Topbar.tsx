'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePlatformStore } from '@/lib/store';
import { performLogout } from '@/lib/auth';
import { DesktopPortalSearch, MobilePortalSearch } from '@/components/shell/PortalSearch';
import {
  Menu,
  Search,
  ShoppingCart,
  Bell,
  ChevronDown,
  LogOut,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface TopbarProps {
  pageTitle: string;
  breadcrumbs?: Array<{ label: string; href?: string }>;
  onOpenMobileMenu?: () => void;
}

export function Topbar({ pageTitle, breadcrumbs, onOpenMobileMenu }: TopbarProps) {
  const { user, cart, notifications, markNotificationRead, markAllNotificationsRead } =
    usePlatformStore();

  const [showNotifs, setShowNotifs] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const isAdmin = user.role === 'admin';
  const myNotifs = notifications.filter((n) => n.role === user.role);
  const unreadCount = myNotifs.filter((n) => !n.read).length;
  const cartCount = cart.length;

  // Click outside listener for dropdowns
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifs(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setShowProfile(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);
    await performLogout();
  };

  return (
    <header className="sticky top-0 z-20 h-[64px] bg-white border-b border-hairline px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      {/* Left: Mobile Toggle + Title & Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 -ml-2 text-ink hover:text-forest focus:outline-none"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          {breadcrumbs && breadcrumbs.length > 0 && (
            <div className="text-[11.5px] text-ink-secondary flex items-center gap-1.5 truncate">
              {breadcrumbs.map((b, i) => (
                <React.Fragment key={i}>
                  {i > 0 && <span>/</span>}
                  {b.href ? (
                    <Link href={b.href} className="hover:text-forest transition-colors">
                      {b.label}
                    </Link>
                  ) : (
                    <span>{b.label}</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
          <h1 className="font-heading font-semibold text-[16px] sm:text-[17.5px] text-ink truncate leading-tight">
            {pageTitle}
          </h1>
        </div>
      </div>

      {/* Right: Global Search, Cart (Buyer), Notifications, Profile */}
      <div className="flex items-center gap-1.5 sm:gap-3.5 shrink-0">
        {/* Mobile Search Trigger */}
        <button
          type="button"
          onClick={() => setMobileSearchOpen(!mobileSearchOpen)}
          className="md:hidden p-2 text-ink-secondary hover:text-forest rounded hover:bg-offwhite transition-colors"
          aria-label="Toggle search"
        >
          <Search className="w-5 h-5" />
        </button>

        {/* Global Search (Desktop) */}
        <DesktopPortalSearch />

        {/* Buyer Cart */}
        {!isAdmin && (
          <Link
            href="/portal/checkout"
            className="relative p-2 text-ink-secondary hover:text-forest rounded hover:bg-offwhite transition-colors"
            title="Order Cart"
          >
            <ShoppingCart className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-forest text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                {cartCount}
              </span>
            )}
          </Link>
        )}

        {/* Notification Bell */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setShowNotifs(!showNotifs)}
            className="relative p-2 text-ink-secondary hover:text-forest rounded hover:bg-offwhite transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-gold text-ink text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown */}
          {showNotifs && (
            <div className="absolute right-0 mt-2 w-[min(360px,calc(100vw-24px))] bg-white border border-hairline rounded shadow-lg z-40">
              <div className="px-4 py-3 border-b border-hairline flex items-center justify-between">
                <span className="font-heading font-semibold text-[14px] text-ink">
                  Notifications
                </span>
                <button
                  type="button"
                  onClick={() => markAllNotificationsRead(user.role)}
                  className="text-[12px] text-forest hover:underline"
                >
                  Mark all read
                </button>
              </div>
              <div className="max-h-[300px] overflow-y-auto divide-y divide-hairline">
                {myNotifs.length === 0 ? (
                  <p className="p-6 text-[13px] text-ink-secondary text-center">
                    No notifications right now.
                  </p>
                ) : (
                  myNotifs.map((n) => (
                    <Link
                      key={n.id}
                      href={n.route || (user.role === 'admin' ? '/admin/dashboard' : '/portal/dashboard')}
                      onClick={() => {
                        markNotificationRead(n.id);
                        setShowNotifs(false);
                      }}
                      className={cn(
                        'block p-3.5 hover:bg-offwhite transition-colors text-left',
                        !n.read && 'bg-sage/20'
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[13px] font-semibold text-ink leading-snug">
                          {n.title}
                        </p>
                        <span className="text-[11px] text-ink-secondary shrink-0">
                          {n.time}
                        </span>
                      </div>
                      <p className="text-[12px] text-ink-secondary mt-1 leading-snug">
                        {n.desc}
                      </p>
                    </Link>
                  ))
                )}
              </div>
              <div className="px-4 py-2.5 border-t border-hairline bg-offwhite/60 text-center">
                <Link
                  href={isAdmin ? '/admin/notifications' : '/portal/notifications'}
                  onClick={() => setShowNotifs(false)}
                  className="text-[12.5px] font-medium text-forest hover:underline"
                >
                  View All Notifications
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Menu */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setShowProfile(!showProfile)}
            className="flex items-center gap-2 pl-1.5 pr-1.5 sm:pr-2 py-1 rounded hover:bg-offwhite transition-colors"
          >
            <div className="w-8 h-8 rounded bg-forest text-white text-[12px] font-semibold flex items-center justify-center shrink-0">
              {user.initials}
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <p className="text-[13px] font-medium text-ink truncate max-w-[130px]">
                {user.name}
              </p>
              <p className="text-[11px] text-ink-secondary truncate max-w-[130px]">
                {user.company}
              </p>
            </div>
            <ChevronDown className="w-4 h-4 text-ink-secondary hidden sm:block" />
          </button>

          {/* Profile Dropdown */}
          {showProfile && (
            <div className="absolute right-0 mt-2 w-[min(240px,calc(100vw-24px))] bg-white border border-hairline rounded shadow-lg py-1.5 z-40 text-[13.5px]">
              <div className="px-4 py-2 border-b border-hairline sm:hidden">
                <p className="font-semibold text-ink">{user.name}</p>
                <p className="text-[11px] text-ink-secondary">{user.company}</p>
              </div>
              <Link
                href={isAdmin ? '/admin/settings' : '/portal/settings'}
                onClick={() => setShowProfile(false)}
                className="block w-full text-left px-4 py-2 text-ink hover:bg-offwhite"
              >
                Account Settings
              </Link>
              <div className="my-1 border-t border-hairline" />
              <button
                type="button"
                disabled={loggingOut}
                onClick={handleLogout}
                className="w-full flex items-center gap-2 text-left px-4 py-2 text-red-700 hover:bg-offwhite disabled:opacity-50 transition-opacity"
              >
                {loggingOut ? (
                  <Loader2 className="w-4 h-4 animate-spin text-red-700" />
                ) : (
                  <LogOut className="w-4 h-4" />
                )}
                <span>{loggingOut ? 'Signing out...' : 'Sign Out'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Expandable Search Bar */}
      {mobileSearchOpen && (
        <MobilePortalSearch onClose={() => setMobileSearchOpen(false)} />
      )}
    </header>
  );
}
