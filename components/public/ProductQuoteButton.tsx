'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { INCOTERMS } from '@/lib/constants';
import { Modal } from '@/components/ui/Modal';
import { ArrowRight, CheckCircle2, Loader2, Send } from 'lucide-react';

interface ProductQuoteButtonProps {
  productName: string;
}

export function ProductQuoteButton({ productName }: ProductQuoteButtonProps) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [country, setCountry] = useState('Ghana');
  const [quantity, setQuantity] = useState('100');
  const [incoterm, setIncoterm] = useState<string>(INCOTERMS[0]);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await api.inquiries.create({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        company: company.trim(),
        country: country.trim() || 'Ghana',
        product: productName,
        quantity: quantity.trim() || '100',
        unit: 'Cartons',
        incoterm,
        message: message.trim(),
      });
      setSubmitted(true);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to submit quotation request.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => {
            setSubmitted(false);
            setErrorMsg(null);
            setOpen(true);
          }}
          className="inline-flex items-center gap-2 bg-forest hover:bg-forest-dark text-white text-[14px] font-medium px-5 py-2.5 rounded transition-colors shadow-xs cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span>Request Quotation</span>
        </button>

        <Link
          href="/portal/catalog"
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
          title={`Request Quote — ${productName}`}
        >
          {submitted ? (
            <div className="py-6 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="font-heading font-semibold text-[18px] text-ink">
                Quotation Request Received
              </h4>
              <p className="text-[13.5px] text-ink-secondary max-w-[380px] mx-auto">
                Our team has received your inquiry for <strong>{productName}</strong> and sent a confirmation to <strong>{email}</strong>.
              </p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="bg-forest hover:bg-forest-dark text-white text-[13px] font-medium px-5 py-2 rounded transition-colors cursor-pointer mt-2"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {errorMsg && (
                <div className="p-3 rounded bg-red-50 border border-red-200 text-red-700 text-[12.5px]">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[12px] font-medium text-ink mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="input-field text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-ink mb-1">
                    Business Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="input-field text-[13px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[12px] font-medium text-ink mb-1">
                    Company / Business *
                  </label>
                  <input
                    type="text"
                    required
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Company name"
                    className="input-field text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-ink mb-1">
                    Destination Country *
                  </label>
                  <input
                    type="text"
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="e.g. Ghana, United Kingdom"
                    className="input-field text-[13px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[12px] font-medium text-ink mb-1">
                    Estimated Quantity (Cartons)
                  </label>
                  <input
                    type="text"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    placeholder="e.g. 100"
                    className="input-field text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-ink mb-1">
                    Delivery Terms
                  </label>
                  <select
                    value={incoterm}
                    onChange={(e) => setIncoterm(e.target.value)}
                    className="input-field text-[13px] cursor-pointer"
                  >
                    <option value="Ghana Domestic Road Delivery">
                      Ghana Domestic Road Delivery
                    </option>
                    {INCOTERMS.map((term) => (
                      <option key={term} value={term}>
                        {term}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-ink mb-1">
                  Packaging or Delivery Notes
                </label>
                <textarea
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share preferred packaging, delivery location, or schedule..."
                  className="input-field text-[13px]"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2 border-t border-hairline">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="border border-hairline hover:bg-offwhite px-4 py-2 rounded text-[13px] font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-forest hover:bg-forest-dark text-white px-5 py-2 rounded text-[13px] font-medium inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{submitting ? 'Submitting...' : 'Send Quote Request'}</span>
                </button>
              </div>
            </form>
          )}
        </Modal>
      )}
    </>
  );
}
