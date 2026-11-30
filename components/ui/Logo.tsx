'use client';

import React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export interface LogoProps {
  /**
   * 'on-light': uses logo1.png with deep forest green lettering, rendering clean and borderless on white/light backgrounds.
   * 'on-dark': uses logo.png with cream & gold lettering, designed for dark backgrounds (footer, hero, auth panel).
   * 'badge': compact square/rounded presentation for collapsed navigation.
   */
  variant?: 'on-light' | 'on-dark' | 'badge';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  href?: string;
  className?: string;
}

export function Logo({
  variant = 'on-light',
  size = 'md',
  href = '/',
  className,
}: LogoProps) {
  const heightClasses = {
    xs: 'h-7 sm:h-8',
    sm: 'h-9 sm:h-10',
    md: 'h-10 sm:h-11 md:h-12',
    lg: 'h-14 sm:h-16',
    xl: 'h-20 sm:h-24',
  }[size];

  // logo1.png is designed with forest green typography for white and light surfaces
  // logo.png has cream typography designed for dark surfaces
  const imgSrc = variant === 'on-dark' ? '/logo.png' : '/logo1.png';

  const content = (
    <div
      className={cn(
        'inline-flex items-center justify-center transition-all',
        variant === 'on-light' && 'bg-transparent py-0.5',
        variant === 'badge' && 'bg-transparent p-0.5',
        variant === 'on-dark' && 'bg-transparent',
        className
      )}
    >
      <img
        src={imgSrc}
        alt="NYULI Foods — Ghanaian Agricultural Processing & Export"
        className={cn(
          heightClasses,
          'w-auto object-contain select-none transition-transform duration-200 group-hover:scale-[1.03]'
        )}
      />
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="focus:outline-none inline-flex items-center group">
        {content}
      </Link>
    );
  }

  return content;
}
