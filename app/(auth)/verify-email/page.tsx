'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { usePlatformStore } from '@/lib/store';
import { hasValidClientSession } from '@/lib/auth';
import { CheckCircle2, AlertCircle, Loader2, ArrowRight, Mail } from 'lucide-react';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';
  const { user, setUser } = usePlatformStore();
  const verifiedTokenRef = useRef<string | null>(null);

  const [state, setState] = useState<'verifying' | 'success' | 'error'>(
    token ? 'verifying' : 'error'
  );
  const [message, setMessage] = useState<string>(
    token ? 'Confirming your email address...' : 'Verification link is missing or incomplete.'
  );
  const [verifiedEmail, setVerifiedEmail] = useState<string>('');
  const [resendEmail, setResendEmail] = useState<string>('');
  const [resending, setResending] = useState(false);
  const [resendFeedback, setResendFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handlePublicResend = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = resendEmail.trim();
    if (!cleaned) return;
    setResending(true);
    setResendFeedback(null);
    try {
      const res = await api.auth.resendVerificationPublic(cleaned);
      setResendFeedback({
        type: 'success',
        text: res.message || 'If an unverified account exists for that email, a fresh link has been sent.',
      });
    } catch (err: unknown) {
      setResendFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to send verification email right now.',
      });
    } finally {
      setResending(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    if (verifiedTokenRef.current === token) return;
    verifiedTokenRef.current = token;
    let active = true;

    api.auth
      .verifyEmail(token)
      .then((res) => {
        if (!active) return;
        setState('success');
        setVerifiedEmail(res.email || '');
        setMessage(res.message || 'Your email address has been verified successfully.');

        // Update cached user state immediately if signed in as this account (read fresh store state)
        const currentUser = usePlatformStore.getState().user;
        if (
          currentUser?.id &&
          currentUser.email?.toLowerCase() === (res.email || '').toLowerCase()
        ) {
          setUser({ ...currentUser, emailVerified: true });
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'This verification link is invalid or has expired.';
        setState('error');
        setMessage(msg);
      });

    return () => {
      active = false;
    };
  }, [token, setUser]);

  const isSignedIn = Boolean(user?.id) && hasValidClientSession();
  const portalTarget = user?.role === 'admin' ? '/admin/dashboard' : '/portal/dashboard';

  if (state === 'verifying') {
    return (
      <div className="py-12 text-center space-y-3">
        <Loader2 className="w-7 h-7 animate-spin text-forest mx-auto" />
        <h2 className="font-heading font-semibold text-[20px] text-ink">
          Verifying Your Email
        </h2>
        <p className="text-[13.5px] text-ink-secondary">{message}</p>
      </div>
    );
  }

  if (state === 'success') {
    return (
      <div className="py-6 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-sage text-forest mx-auto flex items-center justify-center">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h2 className="font-heading font-semibold text-[22px] text-ink">
            Email Verified
          </h2>
          <p className="text-[14px] text-ink-secondary leading-relaxed max-w-[380px] mx-auto">
            {message}
            {verifiedEmail && (
              <>
                {' '}
                (<strong className="text-ink">{verifiedEmail}</strong>)
              </>
            )}
          </p>
        </div>

        <div className="pt-2">
          <Link
            href={isSignedIn ? portalTarget : '/login'}
            className="inline-flex items-center justify-center gap-2 bg-forest hover:bg-forest-dark text-white font-medium text-[14px] px-6 py-2.5 rounded transition-colors shadow-xs"
          >
            <span>{isSignedIn ? 'Continue to Portal' : 'Sign In to Your Account'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="py-6 text-center space-y-4">
      <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 text-red-600 mx-auto flex items-center justify-center">
        <AlertCircle className="w-6 h-6" />
      </div>
      <div className="space-y-1.5">
        <h2 className="font-heading font-semibold text-[22px] text-ink">
          Verification Link Invalid or Expired
        </h2>
        <p className="text-[13.5px] text-ink-secondary leading-relaxed max-w-[380px] mx-auto">
          {message}
        </p>
      </div>

      <form
        onSubmit={handlePublicResend}
        className="max-w-[380px] mx-auto pt-2 text-left space-y-2.5 bg-offwhite/70 border border-hairline rounded p-4"
      >
        <label className="block text-[12px] font-medium text-ink">
          Request a fresh verification link
        </label>
        <div className="flex gap-2">
          <input
            type="email"
            required
            value={resendEmail}
            onChange={(e) => setResendEmail(e.target.value)}
            placeholder="you@company.com"
            className="input-field flex-1 text-[13px]"
          />
          <button
            type="submit"
            disabled={resending}
            className="inline-flex items-center justify-center gap-1.5 bg-forest hover:bg-forest-dark text-white font-medium text-[12.5px] px-3.5 py-2 rounded transition-colors disabled:opacity-60 cursor-pointer shrink-0"
          >
            {resending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
            <span>Resend</span>
          </button>
        </div>
        {resendFeedback && (
          <p
            className={`text-[12px] leading-snug ${
              resendFeedback.type === 'success' ? 'text-forest' : 'text-red-600'
            }`}
          >
            {resendFeedback.text}
          </p>
        )}
      </form>

      <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
        <Link
          href={isSignedIn ? portalTarget : '/login'}
          className="inline-flex items-center justify-center gap-2 border border-hairline hover:bg-offwhite text-ink font-medium text-[13.5px] px-5 py-2.5 rounded transition-colors"
        >
          <span>{isSignedIn ? 'Return to Dashboard' : 'Back to Sign In'}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-forest mx-auto" />
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
