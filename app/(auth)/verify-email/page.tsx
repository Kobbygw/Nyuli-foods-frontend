'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { usePlatformStore } from '@/lib/store';
import { hasValidClientSession } from '@/lib/auth';
import { CheckCircle2, AlertCircle, Loader2, ArrowRight } from 'lucide-react';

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

      <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
        <Link
          href={isSignedIn ? portalTarget : '/login'}
          className="inline-flex items-center justify-center gap-2 bg-forest hover:bg-forest-dark text-white font-medium text-[13.5px] px-5 py-2.5 rounded transition-colors"
        >
          <span>{isSignedIn ? 'Return to Dashboard' : 'Sign In to Request New Link'}</span>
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
