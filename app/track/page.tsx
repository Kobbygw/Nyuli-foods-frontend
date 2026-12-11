'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { api } from '@/lib/api';
import {
  AlertCircle,
  ArrowRight,
  Loader2,
  Mail,
  Package,
  Search,
  ShieldCheck,
} from 'lucide-react';

export default function PublicTrackLookupPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'code' | 'email'>('code');
  const [trackingCode, setTrackingCode] = useState('');
  const [orderId, setOrderId] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'code') {
        const clean = trackingCode.trim().toUpperCase();
        if (!clean) {
          setError('Please enter your tracking code (e.g. NYU-7K4M-9P2X).');
          setLoading(false);
          return;
        }
        const order = await api.publicCommerce.trackByCode(clean);
        router.push(`/track/${encodeURIComponent(order.trackingCode || clean)}`);
      } else {
        const order = await api.publicCommerce.trackLookup({
          orderId: orderId.trim(),
          email: email.trim(),
        });
        router.push(`/track/${encodeURIComponent(order.trackingCode)}`);
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'We could not find an order matching those details.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-offwhite text-ink flex flex-col">
      <PublicHeader />

      <main className="flex-1 pt-28 pb-20 px-4 sm:px-6 flex items-center justify-center">
        <div className="w-full max-w-[520px] bg-white border border-hairline rounded-lg p-6 sm:p-8 shadow-xs space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-sage text-forest mx-auto flex items-center justify-center">
              <Package className="w-6 h-6" />
            </div>
            <h1 className="font-heading font-semibold text-[24px] sm:text-[28px] text-ink">
              Track Your Order
            </h1>
            <p className="text-[13.5px] text-ink-secondary leading-relaxed">
              Enter the tracking code from your NYULI Foods confirmation email to view live milestones, cold-chain temperature, and payment receipts — no login required.
            </p>
          </div>

          {/* Lookup Mode Toggle */}
          <div className="grid grid-cols-2 gap-1.5 bg-offwhite p-1 rounded border border-hairline text-[12.5px] font-medium">
            <button
              type="button"
              onClick={() => {
                setMode('code');
                setError(null);
              }}
              className={`py-2 rounded transition-colors cursor-pointer ${
                mode === 'code'
                  ? 'bg-white text-forest font-semibold shadow-2xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Tracking Code
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('email');
                setError(null);
              }}
              className={`py-2 rounded transition-colors cursor-pointer ${
                mode === 'email'
                  ? 'bg-white text-forest font-semibold shadow-2xs'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              Order ID + Email
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'code' ? (
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1.5">
                  Tracking Code *
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-ink-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={trackingCode}
                    onChange={(e) => setTrackingCode(e.target.value.toUpperCase())}
                    placeholder="e.g. NYU-7K4M-9P2X"
                    className="input-field pl-9 font-mono tracking-wider uppercase"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3.5">
                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    Order Reference *
                  </label>
                  <input
                    type="text"
                    required
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value.toUpperCase())}
                    placeholder="e.g. NYU-2026-014"
                    className="input-field font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    Order Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-ink-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="input-field pl-9"
                    />
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 rounded p-3 text-[12.5px] text-red-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-forest hover:bg-forest-dark text-white font-semibold text-[14px] py-2.5 px-4 rounded transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Locating Order...</span>
                </>
              ) : (
                <>
                  <span>Track Order Live</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="pt-4 border-t border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px] text-ink-secondary">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-forest" />
              No account needed to track
            </span>
            <Link href="/login" className="text-forest font-medium hover:underline">
              Have a company account? Sign in
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
