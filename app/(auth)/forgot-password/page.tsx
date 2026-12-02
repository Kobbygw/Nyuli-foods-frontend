'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Mail,
  Send,
} from 'lucide-react';

export default function ForgotPasswordPage() {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return;

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.auth.forgotPassword(cleanEmail);
      setSubmittedEmail(cleanEmail);
      showToast(res.message || 'Recovery instructions dispatched.');
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to process recovery request. Please try again.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  if (submittedEmail) {
    return (
      <div className="space-y-6">
        <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
          <CheckCircle2 className="w-6 h-6" />
        </div>

        <div className="space-y-2">
          <span className="inline-block text-[11px] font-bold uppercase tracking-[0.12em] text-forest bg-sage px-2.5 py-0.5 rounded">
            Recovery Email Sent
          </span>
          <h2 className="font-heading font-semibold text-[24px] text-ink leading-tight">
            Check Your Inbox
          </h2>
          <p className="text-[14px] text-ink-secondary leading-relaxed">
            If an account exists for <strong className="text-ink">{submittedEmail}</strong>, we have dispatched a secure password reset link.
          </p>
        </div>

        <div className="p-4 rounded bg-offwhite border border-hairline text-[12.5px] text-ink-secondary space-y-1.5 leading-relaxed">
          <p className="font-semibold text-ink">Important Security Notes</p>
          <p>&bull; The recovery link is single-use and expires automatically after <strong>60 minutes</strong>.</p>
          <p>&bull; Didn&rsquo;t see it within a minute? Check your spam/junk folder or try again below.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-5 py-2.5 rounded transition-colors shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Sign In</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setSubmittedEmail(null);
              setErrorMsg(null);
            }}
            className="text-[13px] font-medium text-forest hover:underline px-2 py-2 cursor-pointer"
          >
            Use a different email
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Link
        href="/login"
        className="text-[13px] text-forest font-medium hover:underline mb-4 inline-flex items-center gap-1.5"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Sign In</span>
      </Link>

      <h2 className="font-heading font-semibold text-[24px] text-ink mb-2">
        Reset Your Password
      </h2>
      <p className="text-[14px] text-ink-secondary mb-6 leading-relaxed">
        Enter your registered business email address and we will send a secure single-use password reset link.
      </p>

      {errorMsg && (
        <div className="mb-4 p-3.5 rounded bg-red-50 border border-red-200 text-red-700 text-[13px] flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[13px] font-medium text-ink mb-1.5">
            Business Email
          </label>
          <div className="relative">
            <input
              type="email"
              required
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field pr-10"
              autoComplete="email"
            />
            <Mail className="w-4 h-4 text-ink-secondary absolute right-3 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-forest hover:bg-forest-dark text-white font-medium text-[14px] py-2.5 rounded transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Sending Recovery Link...</span>
            </>
          ) : (
            <>
              <Send className="w-3.5 h-3.5" />
              <span>Send Recovery Link</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}
