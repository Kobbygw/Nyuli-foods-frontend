import React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  status?: string;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  children?: React.ReactNode;
}

export function Badge({ status, variant, className, children, ...props }: BadgeProps) {
  const text = children || status || '';
  const s = String(status || children || '').toLowerCase();

  let colorClasses = 'bg-offwhite text-ink-secondary border-hairline';

  if (variant) {
    switch (variant) {
      case 'success':
        colorClasses = 'bg-sage text-forest border-sage-dark';
        break;
      case 'warning':
        colorClasses = 'bg-gold-soft text-[#7A5908] border-gold/40';
        break;
      case 'danger':
        colorClasses = 'bg-red-50 text-red-700 border-red-200';
        break;
      case 'info':
        colorClasses = 'bg-sage/40 text-forest border-sage';
        break;
    }
  } else {
    // Automatic semantic matching based on standard platform statuses
    if (
      s === 'active' ||
      s === 'delivered' ||
      s === 'paid in full' ||
      s === 'in stock' ||
      s === 'published'
    ) {
      colorClasses = 'bg-sage text-forest border-sage-dark';
    } else if (
      s === 'pending admin approval' ||
      s === 'pending confirmation' ||
      s === 'pending' ||
      s === 'proof submitted' ||
      s === 'deposit paid' ||
      s === 'in progress'
    ) {
      colorClasses = 'bg-gold-soft text-[#7A5908] border-gold/40';
    } else if (
      s === 'suspended' ||
      s === 'rejected' ||
      s === 'cancelled' ||
      s === 'unpaid' ||
      s === 'expired' ||
      s === 'out of stock'
    ) {
      colorClasses = 'bg-red-50 text-red-700 border-red-200';
    } else if (
      s === 'in transit' ||
      s === 'processing' ||
      s === 'confirmed' ||
      s === 'dispatched' ||
      s === 'dispatched / exported'
    ) {
      colorClasses = 'bg-sage/60 text-forest border-sage-dark';
    } else if (s === 'seasonal' || s === 'draft') {
      colorClasses = 'bg-gold-soft/50 text-[#8B6B10] border-gold/30';
    }
  }

  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded text-[11.5px] font-semibold border tabular-nums whitespace-nowrap',
        colorClasses,
        className
      )}
      {...props}
    >
      {text}
    </span>
  );
}
