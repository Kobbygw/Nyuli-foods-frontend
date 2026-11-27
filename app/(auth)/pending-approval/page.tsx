'use client';

import React from 'react';
import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export default function PendingApprovalPage() {
  return (
    <div className="border border-hairline rounded p-7 bg-offwhite">
      <div className="mb-4">
        <Badge status="Pending Admin Approval" />
      </div>

      <h2 className="font-heading font-semibold text-[23px] text-ink mb-2">
        Application Submitted for Review
      </h2>

      <p className="text-[14px] text-ink-secondary leading-relaxed mb-5">
        Thank you for applying for a NYULI Foods Buyer Portal account. Our export operations team verifies all international B2B applications and phytosanitary import credentials prior to granting active portal access.
      </p>

      <div className="bg-white border border-hairline rounded p-4 text-[13px] space-y-2 mb-6">
        <div className="flex items-center gap-2 font-medium text-ink">
          <ShieldCheck className="w-4 h-4 text-forest" />
          <span>Account Lifecycle States:</span>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <Badge status="Pending Admin Approval" />
          <Badge status="Active" />
          <Badge status="Suspended" />
        </div>
        <p className="text-[12px] text-ink-secondary pt-1">
          Once verified, you will receive full access to our pricing catalog, specimen certificates of origin, and purchase order submission desk.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-5 py-2.5 rounded transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Sign In</span>
        </Link>
      </div>
    </div>
  );
}
