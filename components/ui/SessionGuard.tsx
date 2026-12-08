'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  SESSION_EXPIRED_EVENT,
  hasValidClientSession,
  isSafeInternalRedirect,
  performLogout,
} from '@/lib/auth';
import { ArrowRight, Clock, Home, Loader2, ShieldAlert } from 'lucide-react';

export function SessionGuard() {
  const pathname = usePathname();
  const [expired, setExpired] = useState(false);
  const [reason, setReason] = useState(
    'For your account security, your session has expired. Please sign in again to continue.'
  );
  const [redirecting, setRedirecting] = useState(false);
  const expiredRef = useRef(false);

  useEffect(() => {
    const triggerExpired = (customReason?: string) => {
      if (expiredRef.current) return;
      expiredRef.current = true;
      if (customReason && customReason.trim()) {
        setReason(customReason.trim());
      }
      setExpired(true);
    };

    const handleEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ reason?: string }>).detail;
      triggerExpired(detail?.reason);
    };

    const checkSessionValidity = () => {
      if (!hasValidClientSession()) {
        triggerExpired(
          'Your authentication session has timed out. Please sign in again to pick up where you left off.'
        );
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkSessionValidity();
      }
    };

    window.addEventListener(SESSION_EXPIRED_EVENT, handleEvent);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', checkSessionValidity);

    // Lightweight initial + periodic check (every 60s)
    const initialTimer = window.setTimeout(checkSessionValidity, 500);
    const intervalId = window.setInterval(checkSessionValidity, 60_000);

    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, handleEvent);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', checkSessionValidity);
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
    };
  }, []);

  if (!expired) return null;

  const handleReauthenticate = async () => {
    setRedirecting(true);
    const search = typeof window !== 'undefined' ? window.location.search : '';
    const candidate = pathname ? `${pathname}${search}` : '';
    const safeRedirect =
      candidate && isSafeInternalRedirect(candidate) ? candidate : '';
    const params = new URLSearchParams({ reason: 'session_expired' });
    if (safeRedirect) {
      params.set('redirect', safeRedirect);
    }
    await performLogout(`/login?${params.toString()}`);
  };

  const handleReturnHome = async () => {
    setRedirecting(true);
    await performLogout('/');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-expired-title"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/55 backdrop-blur-xs p-4"
    >
      <div className="bg-white border border-hairline rounded-md shadow-xl max-w-[440px] w-full overflow-hidden">
        {/* Top Accent Strip */}
        <div className="h-1.5 bg-forest w-full" />

        <div className="p-6 sm:p-7 space-y-5">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-full bg-gold-soft border border-gold/40 flex items-center justify-center text-[#7A5908] shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 text-[10.5px] font-bold uppercase tracking-[0.12em] text-forest bg-sage px-2 py-0.5 rounded">
                <ShieldAlert className="w-3 h-3" />
                <span>Security Notice</span>
              </span>
              <h2
                id="session-expired-title"
                className="font-heading font-semibold text-[20px] text-ink leading-tight"
              >
                Your Session Has Expired
              </h2>
            </div>
          </div>

          <p className="text-[13.5px] text-ink-secondary leading-relaxed">
            {reason}
          </p>

          <div className="p-3.5 rounded bg-offwhite border border-hairline text-[12px] text-ink-secondary leading-relaxed">
            Once you sign back in, you will be returned directly to{' '}
            <strong className="text-ink font-medium">{pathname || 'your workspace'}</strong>.
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleReauthenticate}
              disabled={redirecting}
              className="flex-1 bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-4 py-2.5 rounded transition-colors inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-60"
            >
              {redirecting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Redirecting to Sign In...</span>
                </>
              ) : (
                <>
                  <span>Sign In Again</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReturnHome}
              disabled={redirecting}
              className="border border-hairline hover:bg-offwhite text-ink-secondary hover:text-ink text-[13px] font-medium px-4 py-2.5 rounded transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Home</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
