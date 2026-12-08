'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('NYULI Route Error:', error);
  }, [error]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center bg-offwhite px-4 py-16">
      <div className="max-w-md w-full bg-white border border-hairline rounded-md shadow-xs overflow-hidden">
        <div className="h-1.5 bg-forest w-full" />
        <div className="p-7 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-full bg-gold-soft border border-gold/40 flex items-center justify-center text-[#7A5908]">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-heading font-semibold text-[22px] text-ink">
              Something Went Wrong
            </h1>
            <p className="text-[13.5px] text-ink-secondary leading-relaxed">
              {error?.message ||
                'An unexpected error occurred while loading this page. Please try again.'}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => reset()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-4 py-2.5 rounded transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Try Again</span>
            </button>
            <Link
              href="/"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 border border-hairline hover:bg-offwhite text-ink-secondary hover:text-ink text-[13.5px] font-medium px-4 py-2.5 rounded transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>Return Home</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
