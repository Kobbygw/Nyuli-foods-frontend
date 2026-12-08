import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Compass, Package } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center bg-offwhite px-4 py-16">
      <div className="max-w-md w-full bg-white border border-hairline rounded-md shadow-xs overflow-hidden">
        <div className="h-1.5 bg-forest w-full" />
        <div className="p-7 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-full bg-sage flex items-center justify-center text-forest">
            <Compass className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-forest">
              404 — Page Not Found
            </p>
            <h1 className="font-heading font-semibold text-[22px] text-ink">
              We Could Not Find That Page
            </h1>
            <p className="text-[13.5px] text-ink-secondary leading-relaxed">
              The link may have moved, expired, or been removed from the NYULI Foods catalog.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
            <Link
              href="/products"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-4 py-2.5 rounded transition-colors"
            >
              <Package className="w-4 h-4" />
              <span>Browse Produce</span>
            </Link>
            <Link
              href="/"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 border border-hairline hover:bg-offwhite text-ink-secondary hover:text-ink text-[13.5px] font-medium px-4 py-2.5 rounded transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
