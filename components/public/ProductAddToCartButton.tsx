'use client';

import React, { useState } from 'react';
import { usePlatformStore } from '@/lib/store';
import { isProductOutOfStock } from '@/lib/utils';
import { dispatchOpenPublicCart } from '@/components/public/PublicCartDrawer';
import { ShoppingCart, Check, Minus, Plus } from 'lucide-react';

interface ProductAddToCartButtonProps {
  productId: string;
  productName: string;
  packaging?: string;
  availability?: string;
}

export function ProductAddToCartButton({
  productId,
  productName,
  packaging,
  availability,
}: ProductAddToCartButtonProps) {
  const { addToCartWithQty, cart } = usePlatformStore();
  const [qty, setQty] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  const outOfStock = isProductOutOfStock({ availability });
  const existingItem = cart.find((c) => c.productId === productId);

  if (outOfStock) {
    return (
      <button
        type="button"
        disabled
        className="bg-offwhite border border-hairline text-ink-muted text-[13.5px] font-medium px-5 py-2.5 rounded cursor-not-allowed inline-flex items-center gap-2"
      >
        <span>Currently Out of Stock</span>
      </button>
    );
  }

  const handleAdd = () => {
    addToCartWithQty(productId, qty, packaging || 'Cartons', {
      name: productName,
      availability,
    });
    setJustAdded(true);
    dispatchOpenPublicCart();
    window.setTimeout(() => setJustAdded(false), 1800);
  };

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center border border-hairline rounded bg-offwhite h-[42px]">
        <button
          type="button"
          onClick={() => setQty((prev) => Math.max(1, prev - 1))}
          className="px-2.5 h-full text-ink-secondary hover:text-ink cursor-pointer"
          aria-label="Decrease cartons"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <input
          type="number"
          min={1}
          step={1}
          value={qty}
          onChange={(e) => setQty(Math.max(1, Math.floor(Number(e.target.value)) || 1))}
          className="w-14 h-full text-center text-[13px] font-semibold text-ink bg-white border-x border-hairline tabular-nums focus:outline-none"
          aria-label="Cartons quantity"
        />
        <button
          type="button"
          onClick={() => setQty((prev) => prev + 1)}
          className="px-2.5 h-full text-ink-secondary hover:text-ink cursor-pointer"
          aria-label="Increase cartons"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      <button
        type="button"
        onClick={handleAdd}
        className="bg-forest hover:bg-forest-dark text-white text-[13.5px] font-semibold px-5 py-2.5 rounded transition-colors inline-flex items-center gap-2 shadow-xs cursor-pointer"
      >
        {justAdded ? (
          <>
            <Check className="w-4 h-4" />
            <span>Added to Cart</span>
          </>
        ) : (
          <>
            <ShoppingCart className="w-4 h-4" />
            <span>
              {existingItem ? `Add More (${existingItem.qty} in Cart)` : 'Add to Cart'}
            </span>
          </>
        )}
      </button>
    </div>
  );
}
