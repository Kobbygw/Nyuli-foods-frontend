'use client';

import React, { Suspense, useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import {
  clearLocalAuthState,
  hasValidClientSession,
  isSafeInternalRedirect,
  setClientSessionCookies,
} from '@/lib/auth';
import { User, UserRole } from '@/types';
import { ArrowRight, Eye, EyeOff, Loader2, AlertCircle, Clock } from 'lucide-react';

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionExpiredNotice = searchParams.get('reason') === 'session_expired';
  const redirectTarget = searchParams.get('redirect') || '';

  const { user, cart, setUser, clearCart, syncFromBackend } = usePlatformStore();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState<{ message: string; isPending?: boolean } | null>(null);
  const navigatingFromSubmitRef = useRef(false);

  // Only auto-redirect if a valid, non-expired JWT exists; purge stale cached users cleanly
  useEffect(() => {
    if (navigatingFromSubmitRef.current) return;
    if (user?.id && user?.email) {
      if (hasValidClientSession()) {
        const target = isSafeInternalRedirect(redirectTarget, user.role)
          ? redirectTarget
          : user.role === 'admin'
          ? '/admin/dashboard'
          : '/portal/dashboard';
        router.replace(target);
      } else {
        clearLocalAuthState();
      }
    }
  }, [user, router, redirectTarget]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setAuthError(null);

    try {
      const data = await api.auth.login({ email: email.trim(), password });

      const initials = data.user.name
        ? data.user.name
            .split(' ')
            .filter(Boolean)
            .map((n: string) => n[0])
            .join('')
            .slice(0, 2)
            .toUpperCase()
        : data.user.email.slice(0, 2).toUpperCase();

      const userObj: User = {
        id: data.user.id,
        role: data.user.role as UserRole,
        name: data.user.name || data.user.email,
        email: data.user.email,
        company: data.user.company || (data.user.role === 'admin' ? 'NYULI Operations' : ''),
        initials: initials || 'U',
        buyerId: data.user.buyer_id || undefined,
        emailVerified: data.user.email_verified ?? true,
      };

      const hadGuestCartOrPortalRedirect =
        userObj.role === 'admin' && (cart.length > 0 || redirectTarget.startsWith('/portal'));

      navigatingFromSubmitRef.current = true;
      setClientSessionCookies(data.access_token, userObj.role, rememberMe ? 86400 : null);
      setUser(userObj);
      if (userObj.role === 'admin' && cart.length > 0) {
        clearCart();
      }
      void syncFromBackend(true);
      if (hadGuestCartOrPortalRedirect) {
        showToast(
          `Signed in as Admin (${userObj.name}). Buyer checkout is for customer accounts — create or manage orders in the Admin Console.`
        );
      } else {
        showToast(`Signed in successfully as ${userObj.name}`);
      }

      // Single deterministic redirect (strictly respecting Admin <-> Buyer portal isolation)
      const target = isSafeInternalRedirect(redirectTarget, userObj.role)
        ? redirectTarget
        : userObj.role === 'admin'
        ? '/admin/dashboard'
        : '/portal/dashboard';
      router.replace(target);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Authentication failed. Please verify your email and password.';
      const isPending =
        message.toLowerCase().includes('pending admin approval') ||
        message.toLowerCase().includes('pending');
      setAuthError({ message, isPending });
      showToast(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-7">
        <h2 className="font-heading font-semibold text-[26px] text-ink mb-1.5">
          Welcome back
        </h2>
        <p className="text-[14px] text-ink-secondary">
          Sign in to access your NYULI Foods portal.
        </p>
      </div>

      {sessionExpiredNotice && !authError && (
        <div className="mb-5 p-4 rounded text-[13px] border bg-gold-soft/70 border-gold/40 text-[#7A5908] flex items-start gap-3">
          <Clock className="w-4 h-4 text-[#7A5908] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-semibold text-[13.5px] text-ink">Your session has expired</p>
            <p className="leading-relaxed text-[12.5px] text-ink-secondary">
              For your account security, please sign in again to continue
              {redirectTarget ? ' where you left off.' : '.'}
            </p>
          </div>
        </div>
      )}

      {authError && (
        <div
          className={`mb-5 p-4 rounded text-[13px] border ${
            authError.isPending
              ? 'bg-amber-50/90 border-amber-200 text-amber-900'
              : 'bg-red-50 border-red-200 text-red-700'
          } flex items-start gap-3`}
        >
          {authError.isPending ? (
            <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <p className="font-semibold text-[13.5px]">
              {authError.isPending ? 'Application Under Review' : 'Authentication Error'}
            </p>
            <p className="leading-relaxed text-[12.5px]">{authError.message}</p>
            {authError.isPending && (
              <Link
                href="/pending-approval"
                className="inline-flex items-center gap-1 text-[12px] font-semibold text-forest hover:underline pt-1"
              >
                <span>View Application Review Details</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            )}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[13px] font-medium text-ink mb-1.5">
            Email Address
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-field"
            placeholder="name@company.com"
            autoComplete="email"
          />
        </div>

        <div>
          <label className="block text-[13px] font-medium text-ink mb-1.5">
            Password
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field pr-16"
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] font-medium text-ink-secondary hover:text-forest flex items-center gap-1 cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showPassword ? 'Hide' : 'Show'}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-[13px]">
          <label className="flex items-center gap-2 text-ink-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="accent-forest"
            />
            <span>Remember me</span>
          </label>
          <Link
            href="/forgot-password"
            className="text-forest font-medium hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-forest hover:bg-forest-dark text-white font-medium text-[14.5px] py-2.5 rounded transition-colors disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
        >
          {loading && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
        </button>
      </form>

      <div className="mt-8 pt-6 border-t border-hairline flex items-center justify-between text-[13px]">
        <span className="text-ink-secondary">New buyer or business?</span>
        <Link
          href={
            isSafeInternalRedirect(redirectTarget)
              ? `/register?redirect=${encodeURIComponent(redirectTarget)}`
              : '/register'
          }
          className="text-forest font-medium hover:underline inline-flex items-center gap-1"
        >
          <span>Create Buyer Account</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="py-16 flex flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="w-6 h-6 animate-spin text-forest" />
          <p className="text-[13.5px] text-ink-secondary">Loading sign in...</p>
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
