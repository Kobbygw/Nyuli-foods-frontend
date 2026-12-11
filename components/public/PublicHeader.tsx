'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ArrowRight, Lock, ShieldCheck, LayoutDashboard, ShoppingCart } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Logo } from '@/components/ui/Logo';
import { usePlatformStore } from '@/lib/store';
import { hasValidClientSession } from '@/lib/auth';
import { PublicCartDrawer, OPEN_PUBLIC_CART_EVENT } from '@/components/public/PublicCartDrawer';

export function PublicHeader() {
  const pathname = usePathname();
  const { user, cart } = usePlatformStore();
  const [mounted, setMounted] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const headerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    const onOpenCart = () => setCartOpen(true);
    window.addEventListener(OPEN_PUBLIC_CART_EVENT, onOpenCart);
    return () => window.removeEventListener(OPEN_PUBLIC_CART_EVENT, onOpenCart);
  }, []);

  const isLoggedIn = mounted && Boolean(user?.id && user?.email) && hasValidClientSession();
  const cartCount = mounted ? cart.length : 0;
  const portalHref = user?.role === 'admin' ? '/admin/dashboard' : '/portal/dashboard';
  const portalLabel = user?.role === 'admin' ? 'Admin Portal' : 'Buyer Portal';

  const navLinks = [
    { label: 'About Us', href: '/about' },
    { label: 'Products', href: '/products' },
    { label: 'Track Order', href: '/track' },
    { label: 'Sustainability', href: '/sustainability' },
    { label: 'Food Safety', href: '/food-safety' },
    { label: 'Contact', href: '/contact' },
  ];

  // Scroll detection to subtly enrich backdrop elevation
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Click outside to dismiss mobile menu
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    if (mobileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [mobileMenuOpen]);

  return (
    <>
    <div
      ref={headerRef}
      className="fixed top-0 inset-x-0 z-50 pt-3 sm:pt-4 px-3 sm:px-6 pointer-events-none transition-all"
    >
      <div className="max-w-[1140px] mx-auto pointer-events-auto">
        {/* Floating Capsule Island */}
        <header
          className={cn(
            'bg-white/95 backdrop-blur-md border border-hairline/90 shadow-sm rounded-full px-4 sm:px-6 py-2 flex items-center justify-between transition-all duration-200',
            isScrolled && 'bg-white/98 shadow-md border-hairline'
          )}
        >
          {/* 1. Left: Brand Mark */}
          <div className="flex items-center gap-3 shrink-0">
            <Logo variant="on-light" size="md" href="/" />
          </div>

          {/* 2. Center: Segmented Navigation Capsule */}
          <nav className="hidden lg:flex items-center gap-1 bg-offwhite/75 p-1 rounded-full border border-hairline/70">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    'px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-all duration-150',
                    isActive
                      ? 'bg-forest text-white font-semibold shadow-2xs'
                      : 'text-ink-secondary hover:text-ink hover:bg-white/70'
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* 3. Right: Desktop Actions */}
          <div className="hidden lg:flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="relative text-[12.5px] font-medium text-ink hover:text-forest px-3 py-1.5 rounded-full hover:bg-offwhite transition-colors inline-flex items-center gap-1.5 border border-transparent hover:border-hairline cursor-pointer"
              aria-label={`Open cart (${cartCount} items)`}
            >
              <ShoppingCart className="w-4 h-4 text-forest shrink-0" />
              <span>Cart</span>
              {cartCount > 0 && (
                <span className="bg-forest text-white text-[10.5px] font-semibold px-1.5 py-0.5 rounded-full leading-none tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>
            {isLoggedIn ? (
              <Link
                href={portalHref}
                className="text-[12.5px] font-semibold text-forest bg-forest/10 hover:bg-forest/15 px-3.5 py-1.5 rounded-full transition-colors flex items-center gap-1.5 border border-forest/20 shadow-2xs"
              >
                {user?.role === 'admin' ? (
                  <ShieldCheck className="w-3.5 h-3.5 text-forest shrink-0" />
                ) : (
                  <LayoutDashboard className="w-3.5 h-3.5 text-forest shrink-0" />
                )}
                <span>{portalLabel}</span>
                <ArrowRight className="w-3 h-3 text-forest" />
              </Link>
            ) : (
              <Link
                href="/login"
                className="text-[12.5px] font-medium text-ink hover:text-forest px-3.5 py-1.5 rounded-full hover:bg-offwhite transition-colors flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5 text-forest shrink-0" />
                <span>Buyer Portal</span>
              </Link>
            )}
            <Link
              href="/contact"
              className="bg-forest hover:bg-forest-dark text-white text-[12.5px] font-semibold px-4.5 py-2 rounded-full transition-all shadow-xs hover:shadow-sm inline-flex items-center gap-1.5"
            >
              <span>Request Quote</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* 4. Mobile Quick CTAs & Menu Toggle */}
          <div className="lg:hidden flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11.5px] font-medium text-ink bg-offwhite border border-hairline hover:border-forest transition-colors cursor-pointer"
              aria-label={`Open cart (${cartCount} items)`}
            >
              <ShoppingCart className="w-3.5 h-3.5 text-forest" />
              {cartCount > 0 && (
                <span className="bg-forest text-white text-[10px] font-semibold px-1.5 py-0.5 rounded-full leading-none tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>
            <Link
              href="/contact"
              className="bg-forest hover:bg-forest-dark text-white text-[11.5px] sm:text-[12px] font-semibold px-2.5 sm:px-3 py-1.5 rounded-full transition-colors shadow-2xs inline-flex items-center gap-1"
            >
              <span>Quote</span>
              <ArrowRight className="w-3 h-3" />
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1.5 sm:p-2 rounded-full text-ink hover:text-forest hover:bg-offwhite transition-colors focus:outline-none min-w-[36px] min-h-[36px] flex items-center justify-center"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </header>

        {/* 5. Mobile Floating Drawer Panel with Smooth Expand/Fade Transition */}
        <div
          className={cn(
            'lg:hidden mt-2 bg-white/98 backdrop-blur-md border border-hairline shadow-xl rounded-2xl overflow-y-auto transition-all duration-300 ease-out',
            mobileMenuOpen
              ? 'max-h-[calc(100vh-80px)] opacity-100 scale-100 translate-y-0 p-4 space-y-3 pointer-events-auto'
              : 'max-h-0 opacity-0 scale-95 -translate-y-2 p-0 border-transparent pointer-events-none'
          )}
        >
          <nav className="space-y-1">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    'flex items-center justify-between py-2.5 px-3.5 rounded-xl text-[14px] font-medium transition-colors',
                    isActive
                      ? 'bg-forest text-white font-semibold'
                      : 'text-ink hover:bg-offwhite'
                  )}
                >
                  <span>{link.label}</span>
                  <ArrowRight
                    className={cn(
                      'w-3.5 h-3.5',
                      isActive ? 'text-white/80' : 'text-ink-secondary/60'
                    )}
                  />
                </Link>
              );
            })}
          </nav>

          <div className="pt-2.5 border-t border-hairline grid grid-cols-1 sm:grid-cols-2 gap-2">
            {isLoggedIn ? (
              <Link
                href={portalHref}
                onClick={() => setMobileMenuOpen(false)}
                className="py-2.5 px-3 text-center text-[13px] font-semibold text-forest bg-forest/10 border border-forest/20 rounded-xl hover:bg-forest/20 flex items-center justify-center gap-1.5 transition-colors"
              >
                {user?.role === 'admin' ? (
                  <ShieldCheck className="w-3.5 h-3.5 text-forest shrink-0" />
                ) : (
                  <LayoutDashboard className="w-3.5 h-3.5 text-forest shrink-0" />
                )}
                <span>{portalLabel}</span>
              </Link>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2.5 px-3 text-center text-[13px] font-medium text-ink bg-offwhite border border-hairline rounded-xl hover:bg-hairline/60 flex items-center justify-center gap-1.5 transition-colors"
              >
                <Lock className="w-3.5 h-3.5 text-forest shrink-0" />
                <span>Buyer Portal</span>
              </Link>
            )}
            <Link
              href="/contact"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2.5 px-3 text-center text-[13px] font-semibold text-white bg-forest hover:bg-forest-dark rounded-xl flex items-center justify-center gap-1.5 shadow-xs transition-colors"
            >
              <span>Request Quote</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
    <PublicCartDrawer isOpen={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}
