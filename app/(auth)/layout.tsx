import React from 'react';
import type { Metadata } from 'next';
import { ToastProvider } from '@/components/ui/Toast';
import { Logo } from '@/components/ui/Logo';

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ToastProvider>
      <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white w-full max-w-full overflow-x-clip">
        {/* Left Editorial Image Panel - Fixed / Non-scrollable on desktop */}
        <div className="relative lg:col-span-5 bg-forest-dark text-white flex flex-col justify-between p-6 sm:p-12 overflow-hidden min-h-[180px] sm:min-h-[240px] lg:h-screen lg:sticky lg:top-0">
          <img
            src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1600&q=85"
            alt="Ghanaian agricultural landscape"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#003820]/95 via-[#004B2B]/75 to-[#003820]/70" />

          {/* Brand Header */}
          <div className="relative z-10 flex items-center">
            <Logo variant="on-dark" size="lg" href="/" />
          </div>

          {/* Headline & Value Proposition */}
          <div className="relative z-10 mt-6 lg:mt-0">
            <p className="text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] text-gold mb-2">
              B2B Export Platform
            </p>
            <h1 className="font-heading font-semibold text-[20px] sm:text-[28px] lg:text-[32px] leading-[1.2] text-white mb-2 sm:mb-3">
              Connecting Ghanaian Agriculture to Global Markets.
            </h1>
            <p className="hidden sm:block text-[14px] text-white/75 leading-relaxed max-w-[380px]">
              Secure order coordination, real-time shipment milestones, and verified export documentation for international food trade partners.
            </p>
          </div>
        </div>

        {/* Right Auth Content Panel */}
        <div className="lg:col-span-7 flex flex-col justify-center px-4 sm:px-12 lg:px-20 py-8 sm:py-12 bg-white min-h-[auto] lg:min-h-screen">
          <div className="max-w-[460px] w-full mx-auto my-auto">{children}</div>
        </div>
      </div>
    </ToastProvider>
  );
}
