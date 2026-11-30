'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { performLogout } from '@/lib/auth';
import {
  Menu,
  Search,
  ShoppingCart,
  Bell,
  ChevronDown,
  LogOut,
  ArrowRightLeft,
  X,
  Package,
  FileText,
  Users,
  Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface TopbarProps {
  pageTitle: string;
  breadcrumbs?: Array<{ label: string; href?: string }>;
  onOpenMobileMenu?: () => void;
}

export function Topbar({ pageTitle, breadcrumbs, onOpenMobileMenu }: TopbarProps) {
  const router = useRouter();
  const { user, logout, cart, notifications, markNotificationRead, markAllNotificationsRead, orders, products, buyers } =
    usePlatformStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const isAdmin = user.role === 'admin';
  const myNotifs = notifications.filter((n) => n.role === user.role);
  const unreadCount = myNotifs.filter((n) => !n.read).length;
  const cartCount = cart.length;

  // Click outside listener for dropdowns
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSearchResults(false);
      }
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

  // Filter omni-search
  const q = searchQuery.trim().toLowerCase();
  const visibleOrders = isAdmin
    ? orders
    : orders.filter((o) => o.buyerId === user.buyerId);

  const matchedOrders = q
    ? visibleOrders.filter(
        (o) =>
          o.id.toLowerCase().includes(q) ||
          o.product.toLowerCase().includes(q) ||
          o.destination.toLowerCase().includes(q)
      )
    : [];

  const matchedProducts = q
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
      )
    : [];

  const matchedBuyers =
    q && isAdmin
      ? buyers.filter(
          (b) =>
            b.company.toLowerCase().includes(q) ||
            b.contact.toLowerCase().includes(q)
        )
      : [];

  const hasSearchResults =
    matchedOrders.length > 0 ||
    matchedProducts.length > 0 ||
    matchedBuyers.length > 0;

  const [loggingOut, setLoggingOut] = useState(false);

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
        <div ref={searchRef} className="relative hidden md:block w-[220px] lg:w-[270px]">
          <Search className="w-4 h-4 text-ink-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowSearchResults(Boolean(e.target.value.trim()));
            }}
            onFocus={() => setShowSearchResults(Boolean(searchQuery.trim()))}
            placeholder="Search order ID, product..."
            className="w-full bg-offwhite border border-hairline rounded pl-9 pr-3 py-1.5 text-[13px] text-ink placeholder:text-ink-secondary focus:outline-none focus:border-forest focus:bg-white transition-colors"
          />

          {/* Search Dropdown */}
          {showSearchResults && (
            <div className="absolute right-0 mt-1.5 w-[320px] max-w-[calc(100vw-32px)] bg-white border border-hairline rounded shadow-lg z-40 max-h-[320px] overflow-y-auto divide-y divide-hairline">
              {!hasSearchResults ? (
                <p className="p-4 text-[13px] text-ink-secondary text-center">
                  No matching records found.
                </p>
              ) : (
                <>
                  {matchedOrders.length > 0 && (
                    <div className="p-2">
                      <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                        Orders
                      </p>
                      {matchedOrders.slice(0, 3).map((o) => (
                        <Link
                          key={o.id}
                          href={isAdmin ? `/admin/orders/${o.id}` : `/portal/orders/${o.id}`}
                          onClick={() => setShowSearchResults(false)}
                          className="flex items-center justify-between p-2 rounded hover:bg-offwhite text-[13px]"
                        >
                          <span className="font-medium text-forest">{o.id}</span>
                          <span className="text-ink-secondary text-[12px] truncate max-w-[150px]">
                            {o.product}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {matchedProducts.length > 0 && (
                    <div className="p-2">
                      <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                        Products
                      </p>
                      {matchedProducts.slice(0, 3).map((p) => (
                        <Link
                          key={p.id}
                          href={isAdmin ? `/admin/products` : `/portal/catalog/${p.id}`}
                          onClick={() => setShowSearchResults(false)}
                          className="flex items-center gap-2.5 p-2 rounded hover:bg-offwhite text-[13px]"
                        >
                          <Package className="w-3.5 h-3.5 text-forest shrink-0" />
                          <span className="font-medium text-ink truncate">{p.name}</span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {matchedBuyers.length > 0 && (
                    <div className="p-2">
                      <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                        Buyers
                      </p>
                      {matchedBuyers.slice(0, 3).map((b) => (
                        <Link
                          key={b.id}
                          href={`/admin/buyers/${b.id}`}
                          onClick={() => setShowSearchResults(false)}
                          className="flex items-center gap-2.5 p-2 rounded hover:bg-offwhite text-[13px]"
                        >
                          <Users className="w-3.5 h-3.5 text-forest shrink-0" />
                          <span className="font-medium text-ink truncate">{b.company}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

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
                      href={n.route}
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
                {loggingOut ? <Loader2 className="w-4 h-4 animate-spin text-red-700" /> : <LogOut className="w-4 h-4" />}
                <span>{loggingOut ? 'Signing out...' : 'Sign Out'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Expandable Search Bar */}
      {mobileSearchOpen && (
        <div className="md:hidden absolute top-[64px] inset-x-0 bg-white border-b border-hairline p-3 shadow-md z-30">
          <div className="relative">
            <Search className="w-4 h-4 text-ink-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setShowSearchResults(Boolean(e.target.value.trim()));
              }}
              placeholder="Search orders, products, buyers..."
              className="w-full bg-offwhite border border-hairline rounded pl-9 pr-9 py-2 text-[13px] text-ink focus:outline-none focus:border-forest"
            />
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen(false);
                setShowSearchResults(false);
                setSearchQuery('');
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-secondary hover:text-ink"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Search Dropdown for Mobile */}
          {showSearchResults && (
            <div className="mt-2 bg-white border border-hairline rounded shadow-lg max-h-[260px] overflow-y-auto divide-y divide-hairline">
              {!hasSearchResults ? (
                <p className="p-4 text-[13px] text-ink-secondary text-center">
                  No matching records found.
                </p>
              ) : (
                <>
                  {matchedOrders.length > 0 && (
                    <div className="p-2">
                      <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                        Orders
                      </p>
                      {matchedOrders.slice(0, 3).map((o) => (
                        <Link
                          key={o.id}
                          href={isAdmin ? `/admin/orders/${o.id}` : `/portal/orders/${o.id}`}
                          onClick={() => {
                            setShowSearchResults(false);
                            setMobileSearchOpen(false);
                          }}
                          className="flex items-center justify-between p-2 rounded hover:bg-offwhite text-[13px]"
                        >
                          <span className="font-medium text-forest">{o.id}</span>
                          <span className="text-ink-secondary text-[12px] truncate max-w-[150px]">
                            {o.product}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {matchedProducts.length > 0 && (
                    <div className="p-2">
                      <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                        Products
                      </p>
                      {matchedProducts.slice(0, 3).map((p) => (
                        <Link
                          key={p.id}
                          href={isAdmin ? `/admin/products` : `/portal/catalog/${p.id}`}
                          onClick={() => {
                            setShowSearchResults(false);
                            setMobileSearchOpen(false);
                          }}
                          className="flex items-center gap-2.5 p-2 rounded hover:bg-offwhite text-[13px]"
                        >
                          <Package className="w-3.5 h-3.5 text-forest shrink-0" />
                          <span className="font-medium text-ink truncate">{p.name}</span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {matchedBuyers.length > 0 && (
                    <div className="p-2">
                      <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                        Buyers
                      </p>
                      {matchedBuyers.slice(0, 3).map((b) => (
                        <Link
                          key={b.id}
                          href={`/admin/buyers/${b.id}`}
                          onClick={() => {
                            setShowSearchResults(false);
                            setMobileSearchOpen(false);
                          }}
                          className="flex items-center gap-2.5 p-2 rounded hover:bg-offwhite text-[13px]"
                        >
                          <Users className="w-3.5 h-3.5 text-forest shrink-0" />
                          <span className="font-medium text-ink truncate">{b.company}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}
    </header>
  );
}
