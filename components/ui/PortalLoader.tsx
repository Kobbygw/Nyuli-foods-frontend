'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface PortalLoaderProps {
  label?: string;
  className?: string;
}

export function PortalLoader({ label = 'Loading...', className }: PortalLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'min-h-[50vh] w-full flex flex-col items-center justify-center gap-3 py-12',
        className
      )}
    >
      <div
        aria-hidden="true"
        className="w-6 h-6 rounded-full border-2 border-hairline border-t-forest animate-spin"
      />
      {label && (
        <p className="text-[13px] font-medium text-ink-muted tracking-tight">
          {label}
        </p>
      )}
      <span className="sr-only">Loading</span>
    </div>
  );
}
