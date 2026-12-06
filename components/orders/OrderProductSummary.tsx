'use client';

import React from 'react';
import { Order } from '@/types';
import { cn } from '@/lib/utils';

export interface OrderProductDisplay {
  primary: string;
  extraCount: number;
  fullLabel: string;
}

export function getOrderProductDisplay(
  order: Pick<Order, 'product' | 'lineItems'>
): OrderProductDisplay {
  const items = Array.isArray(order.lineItems) ? order.lineItems : [];
  if (items.length > 0) {
    const primary = items[0]?.productName || order.product || '—';
    const extraCount = Math.max(0, items.length - 1);
    const fullLabel = items
      .map((item) => {
        const qtyLabel = item.cartons === 1 ? '1 Carton' : `${item.cartons} Cartons`;
        return `${item.productName} (${qtyLabel})`;
      })
      .join(', ');
    return { primary, extraCount, fullLabel };
  }

  const raw = (order.product || '').trim();
  if (!raw) {
    return { primary: '—', extraCount: 0, fullLabel: '—' };
  }

  const parts = raw
    .split(/\s+\+\s+/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length > 1) {
    const firstClean = parts[0].replace(/\s*\(\d+\s*Cartons?\)\s*$/i, '').trim() || parts[0];
    return {
      primary: firstClean,
      extraCount: parts.length - 1,
      fullLabel: parts.join(', '),
    };
  }

  return { primary: raw, extraCount: 0, fullLabel: raw };
}

interface OrderProductSummaryProps {
  order: Pick<Order, 'product' | 'lineItems'>;
  className?: string;
  textClassName?: string;
}

export function OrderProductSummary({
  order,
  className,
  textClassName,
}: OrderProductSummaryProps) {
  const { primary, extraCount, fullLabel } = getOrderProductDisplay(order);

  return (
    <span
      title={fullLabel}
      className={cn('inline-flex items-center gap-1.5 min-w-0 max-w-full align-middle', className)}
    >
      <span className={cn('truncate', textClassName)}>{primary}</span>
      {extraCount > 0 && (
        <span className="shrink-0 text-[11px] font-medium text-ink-secondary bg-offwhite border border-hairline px-1.5 py-0.5 rounded leading-none whitespace-nowrap">
          +{extraCount} more
        </span>
      )}
    </span>
  );
}
