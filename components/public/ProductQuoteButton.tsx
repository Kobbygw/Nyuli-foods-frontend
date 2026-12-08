'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Modal } from '@/components/ui/Modal';
import { QuoteRequestForm } from '@/components/public/QuoteRequestForm';
import { ArrowRight, Send } from 'lucide-react';

interface ProductQuoteButtonProps {
  productName: string;
}

export function ProductQuoteButton({ productName }: ProductQuoteButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 bg-forest hover:bg-forest-dark text-white text-[14px] font-medium px-5 py-2.5 rounded transition-colors shadow-xs cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span>Request Quotation</span>
        </button>

        <Link
          href="/login?redirect=%2Fportal%2Fcatalog"
          className="inline-flex items-center gap-2 border border-forest text-forest hover:bg-sage/40 text-[14px] font-medium px-5 py-2.5 rounded transition-colors"
        >
          <span>Order in Buyer Portal</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {open && (
        <Modal
          isOpen={open}
          onClose={() => setOpen(false)}
          title={`Request Quotation — ${productName}`}
        >
          <QuoteRequestForm
            fixedProductName={productName}
            compact
            onCancel={() => setOpen(false)}
            onDone={() => setOpen(false)}
          />
        </Modal>
      )}
    </>
  );
}
