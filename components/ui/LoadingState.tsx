'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { Logo } from './Logo';

export interface LoadingStateProps {
  message?: string;
  subtext?: string;
  fullScreen?: boolean;
  variant?: 'light' | 'dark';
  className?: string;
}

export function LoadingState({
  message = 'Loading NYULI Foods...',
  subtext = 'Connecting to Ghanaian agricultural export desk...',
  fullScreen = true,
  variant = 'light',
  className,
}: LoadingStateProps) {
  const isDark = variant === 'dark';

  const containerClasses = fullScreen
    ? cn(
        'fixed inset-0 z-50 flex flex-col items-center justify-center p-6 animate-fade-in',
        isDark ? 'bg-[#06180F] text-white' : 'bg-offwhite text-ink',
        className
      )
    : cn(
        'flex flex-col items-center justify-center py-16 px-6 rounded animate-fade-in',
        isDark ? 'bg-[#06180F] text-white' : 'bg-white border border-hairline text-ink',
        className
      );

  return (
    <div className={containerClasses} role="status" aria-live="polite">
      {/* Animated Nyuli Foods Logo */}
      <div className="relative mb-6">
        <div className="animate-logo-breath">
          <Logo
            variant={isDark ? 'on-dark' : 'on-light'}
            size="lg"
            href=""
            className="cursor-default"
          />
        </div>
      </div>

      {/* Progress Bar with Dual-Tone Shimmer */}
      <div className="w-56 sm:w-64 h-1.5 bg-hairline/80 rounded-full overflow-hidden relative mb-4">
        <div className="absolute inset-y-0 left-0 w-full bg-forest rounded-full" />
        <div className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-gold to-transparent animate-progress-shimmer rounded-full" />
      </div>

      {/* Status Typography */}
      <div className="text-center max-w-sm px-4">
        <p className="font-heading font-semibold text-[15px] sm:text-[16px] tracking-tight">
          {message}
        </p>
        {subtext && (
          <p
            className={cn(
              'text-[12.5px] mt-1 leading-relaxed',
              isDark ? 'text-white/60' : 'text-ink-muted'
            )}
          >
            {subtext}
          </p>
        )}
      </div>

      <span className="sr-only">Loading...</span>
    </div>
  );
}
