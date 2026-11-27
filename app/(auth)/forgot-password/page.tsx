'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/Toast';
import { ArrowLeft } from 'lucide-react';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    setTimeout(() => {
      showToast('Password recovery instructions sent to your business email.');
      router.push('/reset-password');
    }, 400);
  };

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
      <p className="text-[14px] text-ink-secondary mb-6">
        Enter your registered business email address and we will dispatch a secure reset link.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[13px] font-medium text-ink mb-1.5">
            Business Email
          </label>
          <input
            type="email"
            required
            placeholder="name@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input-field"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-forest hover:bg-forest-dark text-white font-medium text-[14px] py-2.5 rounded transition-colors disabled:opacity-60"
        >
          {loading ? 'Sending Instructions...' : 'Send Recovery Link'}
        </button>
      </form>
    </div>
  );
}
