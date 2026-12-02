'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react';

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = (searchParams.get('token') || '').trim();
  const hasValidTokenFormat = token.length >= 16;

  const { showToast } = useToast();

  const [verifying, setVerifying] = useState(hasValidTokenFormat);
  const [verifyError, setVerifyError] = useState<string | null>(
    hasValidTokenFormat
      ? null
      : 'Missing or invalid password reset link. Please request a fresh recovery link.'
  );
  const [accountEmail, setAccountEmail] = useState<string>('');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  useEffect(() => {
    if (!hasValidTokenFormat) return;
    let active = true;

    api.auth
      .verifyPasswordReset(token)
      .then((res) => {
        if (!active) return;
        setAccountEmail(res.email || '');
        setVerifyError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const msg =
          err instanceof Error
            ? err.message
            : 'This password reset link is invalid or has expired.';
        setVerifyError(msg);
      })
      .finally(() => {
        if (active) setVerifying(false);
      });

    return () => {
      active = false;
    };
  }, [token, hasValidTokenFormat]);

  const passwordChecks = useMemo(
    () => ({
      minLength: password.length >= 8,
      hasUpper: /[A-Z]/.test(password),
      hasLower: /[a-z]/.test(password),
      hasNumber: /\d/.test(password),
    }),
    [password]
  );

  const strengthScore = useMemo(
    () => Object.values(passwordChecks).filter(Boolean).length,
    [passwordChecks]
  );

  const passwordsMatch = password.length > 0 && password === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!passwordChecks.minLength) {
      setFormError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await api.auth.resetPassword({ token, password });
      setCompleted(true);
      showToast('Password updated successfully. Please sign in.');
      setTimeout(() => {
        router.replace('/login');
      }, 1500);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to update password. Please request a fresh recovery link.';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (verifying) {
    return (
      <div className="py-16 flex flex-col items-center justify-center text-center gap-3">
        <div className="w-12 h-12 rounded-full bg-sage flex items-center justify-center text-forest">
          <Loader2 className="w-6 h-6 animate-spin" />
        </div>
        <h2 className="font-heading font-semibold text-[20px] text-ink">
          Validating Recovery Link
        </h2>
        <p className="text-[13.5px] text-ink-secondary max-w-[340px]">
          Confirming your secure password reset token...
        </p>
      </div>
    );
  }

  if (completed) {
    return (
      <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <div className="space-y-1.5">
          <h2 className="font-heading font-semibold text-[23px] text-ink">
            Password Updated
          </h2>
          <p className="text-[14px] text-ink-secondary max-w-[360px]">
            Your password has been securely changed. Redirecting you to sign in...
          </p>
        </div>
        <Link
          href="/login"
          className="text-[13px] font-semibold text-forest hover:underline pt-1"
        >
          Go to Sign In now &rarr;
        </Link>
      </div>
    );
  }

  if (verifyError) {
    return (
      <div className="space-y-6">
        <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-red-600">
          <AlertCircle className="w-6 h-6" />
        </div>

        <div className="space-y-2">
          <span className="inline-block text-[11px] font-bold uppercase tracking-[0.12em] text-red-700 bg-red-50 border border-red-200 px-2.5 py-0.5 rounded">
            Link Expired or Invalid
          </span>
          <h2 className="font-heading font-semibold text-[24px] text-ink leading-tight">
            Unable to Reset Password
          </h2>
          <p className="text-[14px] text-ink-secondary leading-relaxed">
            {verifyError}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href="/forgot-password"
            className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-5 py-2.5 rounded transition-colors shadow-xs"
          >
            <span>Request New Reset Link</span>
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-secondary hover:text-forest px-2 py-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Sign In</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2 className="font-heading font-semibold text-[24px] text-ink mb-2">
        Create New Password
      </h2>
      <p className="text-[14px] text-ink-secondary mb-6 leading-relaxed">
        Choose a strong password for your NYULI Foods account.
      </p>

      {formError && (
        <div className="mb-4 p-3.5 rounded bg-red-50 border border-red-200 text-red-700 text-[13px] flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {accountEmail && (
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              Account Email
            </label>
            <div className="relative">
              <input
                type="email"
                value={accountEmail}
                disabled
                readOnly
                className="input-field pr-9 bg-offwhite text-ink-secondary cursor-not-allowed"
              />
              <Mail className="w-4 h-4 text-ink-secondary absolute right-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>
        )}

        <div>
          <label className="block text-[13px] font-medium text-ink mb-1.5">
            New Password *
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field pr-16"
              autoComplete="new-password"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] font-medium text-ink-secondary hover:text-forest inline-flex items-center gap-1 cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showPassword ? 'Hide' : 'Show'}</span>
            </button>
          </div>

          {password.length > 0 && (
            <div className="mt-2 space-y-2">
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((level) => (
                  <div
                    key={level}
                    className={`h-1 rounded-full transition-colors ${
                      strengthScore >= level
                        ? strengthScore <= 2
                          ? 'bg-amber-500'
                          : 'bg-forest'
                        : 'bg-hairline'
                    }`}
                  />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11.5px]">
                <span className={passwordChecks.minLength ? 'text-forest flex items-center gap-1' : 'text-ink-secondary flex items-center gap-1'}>
                  <Check className={`w-3 h-3 ${passwordChecks.minLength ? 'opacity-100' : 'opacity-30'}`} />
                  At least 8 characters
                </span>
                <span className={passwordChecks.hasUpper ? 'text-forest flex items-center gap-1' : 'text-ink-secondary flex items-center gap-1'}>
                  <Check className={`w-3 h-3 ${passwordChecks.hasUpper ? 'opacity-100' : 'opacity-30'}`} />
                  Uppercase letter
                </span>
                <span className={passwordChecks.hasLower ? 'text-forest flex items-center gap-1' : 'text-ink-secondary flex items-center gap-1'}>
                  <Check className={`w-3 h-3 ${passwordChecks.hasLower ? 'opacity-100' : 'opacity-30'}`} />
                  Lowercase letter
                </span>
                <span className={passwordChecks.hasNumber ? 'text-forest flex items-center gap-1' : 'text-ink-secondary flex items-center gap-1'}>
                  <Check className={`w-3 h-3 ${passwordChecks.hasNumber ? 'opacity-100' : 'opacity-30'}`} />
                  Contains a number
                </span>
              </div>
            </div>
          )}
        </div>

        <div>
          <label className="block text-[13px] font-medium text-ink mb-1.5">
            Confirm New Password *
          </label>
          <div className="relative">
            <input
              type={showConfirm ? 'text' : 'password'}
              required
              minLength={8}
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="input-field pr-16"
              autoComplete="new-password"
            />
            <button
              type="button"
              onClick={() => setShowConfirm(!showConfirm)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] font-medium text-ink-secondary hover:text-forest inline-flex items-center gap-1 cursor-pointer"
            >
              {showConfirm ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showConfirm ? 'Hide' : 'Show'}</span>
            </button>
          </div>
          {confirmPassword.length > 0 && !passwordsMatch && (
            <p className="text-[11.5px] text-red-600 mt-1">Passwords do not match.</p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting || !passwordChecks.minLength || !passwordsMatch}
          className="w-full bg-forest hover:bg-forest-dark text-white font-medium text-[14px] py-2.5 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Updating Password...</span>
            </>
          ) : (
            <>
              <Lock className="w-4 h-4" />
              <span>Update Password</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="py-16 flex flex-col items-center justify-center text-center gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-forest" />
          <p className="text-[13.5px] text-ink-secondary">Loading password recovery...</p>
        </div>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
