'use client';

import React, { useEffect, useState } from 'react';
import { usePlatformStore } from '@/lib/store';
import { api } from '@/lib/api';
import { hasValidClientSession } from '@/lib/auth';
import { Mail, Loader2, CheckCircle2, RefreshCw } from 'lucide-react';

/**
 * Calm, non-blocking verification banner shown at the top of the Buyer Portal
 * whenever the authenticated buyer's email address has not yet been verified.
 */
export function EmailVerificationBanner() {
  const { user, setUser } = usePlatformStore();

  const [resending, setResending] = useState(false);
  const [checking, setChecking] = useState(false);
  const [statusNote, setStatusNote] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Quietly check fresh verification status from /auth/me on mount so verification
  // completed in another browser tab clears the banner automatically.
  useEffect(() => {
    if (!user?.id || user.role !== 'buyer' || !hasValidClientSession()) return;

    let active = true;
    api.auth
      .me()
      .then((me) => {
        if (!active || !me) return;
        const freshVerified = me.email_verified ?? true;
        if (freshVerified !== user.emailVerified) {
          setUser({ ...user, emailVerified: freshVerified });
        }
      })
      .catch(() => {
        // Handled globally by SessionGuard if 401
      });

    return () => {
      active = false;
    };
    // Only re-check when user identity changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.role]);

  if (!user?.id || user.role !== 'buyer' || user.emailVerified !== false) {
    return null;
  }

  const handleResend = async () => {
    setResending(true);
    setStatusNote(null);
    try {
      const res = await api.auth.resendVerification();
      if (res.already_verified) {
        setUser({ ...user, emailVerified: true });
        return;
      }
      setStatusNote({
        type: 'success',
        text: res.message || `Verification link sent to ${user.email}. Check your inbox.`,
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Unable to resend verification email right now. Please try again shortly.';
      setStatusNote({ type: 'error', text: msg });
    } finally {
      setResending(false);
    }
  };

  const handleRefreshStatus = async () => {
    setChecking(true);
    setStatusNote(null);
    try {
      const me = await api.auth.me();
      if (me?.email_verified) {
        setUser({ ...user, emailVerified: true });
      } else {
        setStatusNote({
          type: 'error',
          text: 'Your email is not verified yet. Please click the link we sent to your inbox.',
        });
      }
    } catch {
      setStatusNote({
        type: 'error',
        text: 'Could not check verification status right now.',
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      role="status"
      className="mb-5 rounded border border-gold/45 bg-gold-soft/75 px-4 py-3 text-[13px] text-ink shadow-2xs"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded bg-white/80 border border-gold/30 text-[#7A5908] flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
            <Mail className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-ink leading-snug">
              Verify your email address
            </p>
            <p className="text-[12.5px] text-ink-secondary leading-snug mt-0.5">
              We sent a verification link to{' '}
              <strong className="text-ink font-medium">{user.email}</strong>. Please confirm your email to secure your account and receive order updates.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 pl-9 sm:pl-0">
          <button
            type="button"
            disabled={resending}
            onClick={handleResend}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-forest hover:bg-forest-dark text-white text-[12px] font-medium transition-colors disabled:opacity-60 cursor-pointer"
          >
            {resending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{resending ? 'Sending...' : 'Resend Email'}</span>
          </button>

          <button
            type="button"
            disabled={checking}
            onClick={handleRefreshStatus}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-gold/40 bg-white hover:bg-offwhite text-ink text-[12px] font-medium transition-colors disabled:opacity-60 cursor-pointer"
            title="Re-check verification status"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-ink-secondary ${checking ? 'animate-spin' : ''}`} />
            <span>I&apos;ve verified</span>
          </button>
        </div>
      </div>

      {statusNote && (
        <div
          className={`mt-2.5 pt-2 border-t border-gold/25 flex items-center gap-1.5 text-[12px] pl-9 sm:pl-9 ${
            statusNote.type === 'success' ? 'text-forest font-medium' : 'text-red-700'
          }`}
        >
          {statusNote.type === 'success' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
          <span>{statusNote.text}</span>
        </div>
      )}
    </div>
  );
}
