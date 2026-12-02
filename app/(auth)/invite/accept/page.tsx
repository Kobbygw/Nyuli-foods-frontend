'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { usePlatformStore } from '@/lib/store';
import { useToast } from '@/components/ui/Toast';
import { InvitationVerifyInfo, User, UserRole } from '@/types';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';

function InviteAcceptContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = (searchParams.get('token') || '').trim();

  const { setUser, syncFromBackend } = usePlatformStore();
  const { showToast } = useToast();

  const hasValidTokenFormat = token.length >= 16;

  const [verifying, setVerifying] = useState(hasValidTokenFormat);
  const [verifyError, setVerifyError] = useState<string | null>(
    hasValidTokenFormat
      ? null
      : 'Missing or malformed invitation token. Please open the exact onboarding link from your invitation email.'
  );
  const [inviteInfo, setInviteInfo] = useState<InvitationVerifyInfo | null>(null);

  const [name, setName] = useState('');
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
      .verifyInvitation(token)
      .then((info) => {
        if (!active) return;
        setInviteInfo(info);
        setName(info.name || '');
        setVerifyError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const message =
          err instanceof Error
            ? err.message
            : 'This invitation link is invalid or has expired. Please request a new invitation from NYULI Operations.';
        setVerifyError(message);
      })
      .finally(() => {
        if (active) setVerifying(false);
      });

    return () => {
      active = false;
    };
  }, [token, hasValidTokenFormat]);

  const passwordChecks = useMemo(() => {
    return {
      minLength: password.length >= 8,
      hasUpper: /[A-Z]/.test(password),
      hasLower: /[a-z]/.test(password),
      hasNumber: /\d/.test(password),
    };
  }, [password]);

  const strengthScore = useMemo(() => {
    return Object.values(passwordChecks).filter(Boolean).length;
  }, [passwordChecks]);

  const passwordsMatch = password.length > 0 && password === confirmPassword;

  const handleAcceptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (name.trim().length < 2) {
      setFormError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!passwordChecks.minLength) {
      setFormError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Passwords do not match. Please re-enter both fields.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await api.auth.acceptInvitation({
        token,
        password,
        name: name.trim(),
      });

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
        company: 'NYULI Operations',
        initials: initials || 'AD',
        buyerId: data.user.buyer_id || undefined,
      };

      if (data.access_token) {
        localStorage.setItem('nyuli_access_token', data.access_token);
        document.cookie = `nyuli_access_token=${data.access_token}; path=/; max-age=86400; SameSite=Lax`;
      }
      document.cookie = `nyuli_session=${userObj.role}; path=/; max-age=86400; SameSite=Lax`;

      setUser(userObj);
      setCompleted(true);
      showToast(`Welcome to NYULI Operations, ${userObj.name}!`);

      // Hydrate fresh admin data in background and navigate into Admin Dashboard
      syncFromBackend().catch(() => {});
      setTimeout(() => {
        router.replace('/admin/dashboard');
      }, 900);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to complete account onboarding. Please try again.';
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
          Verifying Your Invitation
        </h2>
        <p className="text-[13.5px] text-ink-secondary max-w-[340px]">
          Validating your secure onboarding token with the NYULI Foods Operations Desk...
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
            Account Activated
          </h2>
          <p className="text-[14px] text-ink-secondary max-w-[360px]">
            Your NYULI Foods Operations Administrator account is ready. Launching your dashboard now...
          </p>
        </div>
        <div className="flex items-center gap-2 text-[13px] text-forest font-medium pt-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Entering Admin Portal...</span>
        </div>
      </div>
    );
  }

  if (verifyError || !inviteInfo) {
    return (
      <div className="space-y-6">
        <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-red-600">
          <AlertCircle className="w-6 h-6" />
        </div>

        <div className="space-y-2">
          <span className="inline-block text-[11px] font-bold uppercase tracking-[0.12em] text-red-700 bg-red-50 border border-red-200 px-2.5 py-0.5 rounded">
            Invitation Unavailable
          </span>
          <h2 className="font-heading font-semibold text-[24px] text-ink leading-tight">
            Unable to Verify Onboarding Link
          </h2>
          <p className="text-[14px] text-ink-secondary leading-relaxed">
            {verifyError}
          </p>
        </div>

        <div className="p-4 rounded bg-offwhite border border-hairline text-[13px] text-ink-secondary leading-relaxed">
          <p className="font-semibold text-ink mb-1">Need a new link?</p>
          <p>
            Contact your NYULI Operations Lead and ask them to click{' '}
            <strong className="text-ink">Resend Email</strong> next to your name under{' '}
            <em>Settings &rarr; Operations Team</em>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-5 py-2.5 rounded transition-colors shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Go to Sign In</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Eyebrow & Heading */}
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-forest bg-sage px-2.5 py-1 rounded mb-3">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Operations Admin Onboarding</span>
        </div>
        <h2 className="font-heading font-semibold text-[25px] text-ink leading-tight">
          Welcome, {inviteInfo.name}
        </h2>
        <p className="text-[14px] text-ink-secondary mt-1.5 leading-relaxed">
          Complete your profile and create a secure password to activate your NYULI Foods administrative account.
        </p>
      </div>

      {/* Invitation Context Card */}
      <div className="mb-6 p-4 rounded bg-offwhite border border-hairline space-y-2 text-[12.5px]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-ink-secondary">Invited By</span>
          <span className="font-semibold text-ink">{inviteInfo.invitedByName}</span>
        </div>
        {inviteInfo.roleTitle && (
          <div className="flex items-center justify-between gap-2">
            <span className="text-ink-secondary">Assigned Desk / Title</span>
            <span className="font-semibold text-forest">{inviteInfo.roleTitle}</span>
          </div>
        )}
        <div className="flex items-center justify-between gap-2">
          <span className="text-ink-secondary">Access Level</span>
          <span className="inline-flex items-center gap-1 font-medium text-forest">
            <UserCheck className="w-3.5 h-3.5" />
            <span>Operations Administrator</span>
          </span>
        </div>
      </div>

      {formError && (
        <div className="mb-4 p-3.5 rounded bg-red-50 border border-red-200 text-red-700 text-[13px] flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleAcceptSubmit} className="space-y-4">
        {/* Locked Corporate Email */}
        <div>
          <label className="block text-[12.5px] font-medium text-ink mb-1">
            Official Corporate Email
          </label>
          <div className="relative">
            <input
              type="email"
              value={inviteInfo.email}
              disabled
              readOnly
              className="input-field pr-9 bg-offwhite text-ink-secondary cursor-not-allowed"
            />
            <Mail className="w-4 h-4 text-ink-secondary absolute right-3 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        {/* Editable Full Name */}
        <div>
          <label className="block text-[12.5px] font-medium text-ink mb-1">
            Full Name *
          </label>
          <input
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="input-field"
          />
        </div>

        {/* Create Password */}
        <div>
          <label className="block text-[12.5px] font-medium text-ink mb-1">
            Create Password *
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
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

          {/* Password Strength Meter */}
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

        {/* Confirm Password */}
        <div>
          <label className="block text-[12.5px] font-medium text-ink mb-1">
            Confirm Password *
          </label>
          <div className="relative">
            <input
              type={showConfirm ? 'text' : 'password'}
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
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

        {/* Submit */}
        <button
          type="submit"
          disabled={submitting || !passwordChecks.minLength || !passwordsMatch}
          className="w-full bg-forest hover:bg-forest-dark text-white font-medium text-[14.5px] py-2.5 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-xs cursor-pointer mt-2"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Activating Account...</span>
            </>
          ) : (
            <>
              <Lock className="w-4 h-4" />
              <span>Activate Account &amp; Enter Portal</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      <div className="mt-7 pt-5 border-t border-hairline flex items-center justify-between text-[12.5px]">
        <span className="text-ink-secondary">Already activated your account?</span>
        <Link href="/login" className="text-forest font-medium hover:underline">
          Sign in instead &rarr;
        </Link>
      </div>
    </div>
  );
}

export default function AcceptAdminInvitePage() {
  return (
    <Suspense
      fallback={
        <div className="py-16 flex flex-col items-center justify-center text-center gap-3">
          <Loader2 className="w-6 h-6 animate-spin text-forest" />
          <p className="text-[13.5px] text-ink-secondary">Preparing onboarding workspace...</p>
        </div>
      }
    >
      <InviteAcceptContent />
    </Suspense>
  );
}
