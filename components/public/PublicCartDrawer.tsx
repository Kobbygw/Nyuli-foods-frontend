'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePlatformStore } from '@/lib/store';
import { hasValidClientSession } from '@/lib/auth';
import { formatPublicProductPricing } from '@/lib/pricing';
import { cn, isProductOutOfStock } from '@/lib/utils';
import {
  X,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  Lock,
  UserPlus,
  Package,
} from 'lucide-react';

export const OPEN_PUBLIC_CART_EVENT = 'nyuli:open-public-cart';

export function dispatchOpenPublicCart() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(OPEN_PUBLIC_CART_EVENT));
  }
}

interface PublicCartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PublicCartDrawer({ isOpen, onClose }: PublicCartDrawerProps) {
  const { cart, products, user, updateCartQty, removeCartItem, clearCart } = usePlatformStore();
  const [isRendered, setIsRendered] = useState(isOpen);
  const [isActive, setIsActive] = useState(false);

  // Smooth mount & slide-in / slide-out transition lifecycle
  useEffect(() => {
    if (isOpen) {
      setIsRendered(true);
      const timer = window.setTimeout(() => setIsActive(true), 20);
      return () => window.clearTimeout(timer);
    } else {
      setIsActive(false);
      const timer = window.setTimeout(() => setIsRendered(false), 300);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isRendered || typeof document === 'undefined') return null;

  const isLoggedIn = Boolean(user?.id && user?.email) && hasValidClientSession();
  const isAdmin = isLoggedIn && user.role === 'admin';
  const totalCartons = cart.reduce((sum, item) => sum + Math.max(1, Number(item.qty) || 1), 0);

  return createPortal(
    <div
      className={cn(
        'fixed inset-0 z-[100] flex justify-end',
        isActive ? 'pointer-events-auto' : 'pointer-events-none'
      )}
      role="dialog"
      aria-modal="true"
      aria-label="Order Cart"
    >
      {/* Backdrop */}
      <div
        className={cn(
          'fixed inset-0 bg-ink/50 backdrop-blur-xs transition-opacity duration-250 ease-out',
          isActive ? 'opacity-100' : 'opacity-0'
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Slide-over Panel */}
      <div
        className={cn(
          'relative z-10 w-full max-w-[430px] bg-white h-full shadow-2xl border-l border-hairline flex flex-col will-change-transform transition-transform duration-300',
          isActive
            ? 'translate-x-0 ease-[cubic-bezier(0.16,1,0.3,1)]'
            : 'translate-x-full ease-in'
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-hairline flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <ShoppingCart className="w-4.5 h-4.5 text-forest" />
            <div>
              <h2 className="font-heading font-semibold text-[16.5px] text-ink leading-tight">
                Order Cart
              </h2>
              <p className="text-[12px] text-ink-secondary tabular-nums">
                {cart.length} produce line{cart.length === 1 ? '' : 's'} · {totalCartons} carton{totalCartons === 1 ? '' : 's'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full text-ink-secondary hover:text-ink hover:bg-offwhite flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close cart"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="w-12 h-12 rounded-full bg-offwhite border border-hairline flex items-center justify-center text-ink-secondary mb-3">
                <Package className="w-5 h-5" />
              </div>
              <p className="font-heading font-semibold text-[15.5px] text-ink mb-1">
                Your cart is empty
              </p>
              <p className="text-[13px] text-ink-secondary max-w-[280px] mb-5">
                Add Ghanaian agricultural produce from our catalog, then sign in or create an account to complete checkout.
              </p>
              <Link
                href="/products"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13px] font-medium px-4 py-2 rounded transition-colors"
              >
                <span>Browse Products</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            cart.map((item, idx) => {
              const prod = products.find((p) => p.id === item.productId);
              const outOfStock = prod ? isProductOutOfStock(prod) : false;
              const pubPrice = prod ? formatPublicProductPricing(prod) : null;

              return (
                <div
                  key={`${item.productId}-${idx}`}
                  className="border border-hairline rounded p-3.5 bg-white space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-[13.5px] text-ink leading-snug truncate">
                        {item.name}
                      </p>
                      <p className="text-[11.5px] text-ink-secondary truncate mt-0.5">
                        {prod?.packaging || item.unit}
                      </p>
                      {pubPrice?.hasPublicPrice && pubPrice.compactLabel && (
                        <p className="text-[11.5px] font-medium text-forest mt-1 tabular-nums">
                          {pubPrice.compactLabel}
                        </p>
                      )}
                      {pubPrice?.wholesaleCompactLabel && (
                        <p className="text-[11px] text-ink-secondary mt-0.5 tabular-nums">
                          Bulk: {pubPrice.wholesaleCompactLabel}
                        </p>
                      )}
                      {outOfStock && (
                        <p className="text-[11px] font-semibold text-red-700 mt-1">
                          Currently Out of Stock — remove before checkout
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeCartItem(idx)}
                      className="p-1 text-ink-secondary hover:text-red-700 rounded transition-colors cursor-pointer shrink-0"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-hairline/70">
                    <span className="text-[11.5px] text-ink-secondary">Cartons</span>
                    <div className="inline-flex items-center border border-hairline rounded bg-offwhite">
                      <button
                        type="button"
                        onClick={() => updateCartQty(idx, Math.max(1, item.qty - 1))}
                        className="px-2 py-1 text-ink-secondary hover:text-ink cursor-pointer"
                        aria-label="Decrease cartons"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <input
                        type="number"
                        min={1}
                        step={1}
                        value={item.qty}
                        onChange={(e) =>
                          updateCartQty(idx, Math.max(1, Math.floor(Number(e.target.value)) || 1))
                        }
                        className="w-14 text-center text-[12.5px] font-semibold text-ink bg-white border-x border-hairline py-1 tabular-nums focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => updateCartQty(idx, item.qty + 1)}
                        className="px-2 py-1 text-ink-secondary hover:text-ink cursor-pointer"
                        aria-label="Increase cartons"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Actions */}
        {cart.length > 0 && (
          <div className="p-5 border-t border-hairline bg-offwhite/70 space-y-3 shrink-0">
            <p className="text-[12px] text-ink-secondary leading-relaxed">
              Your cart is saved automatically. Wholesale volume discounts apply automatically at checkout — no account required.
            </p>

            {isLoggedIn && !isAdmin ? (
              <Link
                href="/portal/checkout"
                onClick={onClose}
                className="w-full bg-forest hover:bg-forest-dark text-white text-[13.5px] font-semibold py-2.5 px-4 rounded transition-colors inline-flex items-center justify-center gap-2 shadow-xs"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : isAdmin ? (
              <Link
                href="/admin/orders"
                onClick={onClose}
                className="w-full bg-forest hover:bg-forest-dark text-white text-[13.5px] font-semibold py-2.5 px-4 rounded transition-colors inline-flex items-center justify-center gap-2 shadow-xs"
              >
                <span>Open Admin Orders Registry</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <div className="space-y-2">
                <Link
                  href="/checkout"
                  onClick={onClose}
                  className="w-full bg-forest hover:bg-forest-dark text-white text-[13.5px] font-semibold py-2.5 px-4 rounded transition-colors inline-flex items-center justify-center gap-2 shadow-xs"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <div className="flex items-center justify-center gap-3 pt-0.5 text-[12px]">
                  <Link
                    href="/login?redirect=/portal/checkout"
                    onClick={onClose}
                    className="text-ink-secondary hover:text-forest font-medium inline-flex items-center gap-1 transition-colors"
                  >
                    <Lock className="w-3 h-3" />
                    <span>Company Sign In</span>
                  </Link>
                  <span className="text-hairline">|</span>
                  <Link
                    href="/register?redirect=/portal/checkout"
                    onClick={onClose}
                    className="text-ink-secondary hover:text-forest font-medium inline-flex items-center gap-1 transition-colors"
                  >
                    <UserPlus className="w-3 h-3" />
                    <span>Register Company</span>
                  </Link>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => clearCart()}
              className="w-full text-center text-[12px] text-ink-secondary hover:text-red-700 py-1 transition-colors cursor-pointer"
            >
              Clear Cart
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
