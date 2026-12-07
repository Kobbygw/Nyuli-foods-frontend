'use client';

import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { AlertTriangle, Loader2, XCircle } from 'lucide-react';

interface CancelOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: string;
  role: 'admin' | 'buyer';
  paymentStatus?: string;
  onConfirm: (reason: string) => Promise<void>;
}

const ADMIN_REASONS = [
  'Buyer requested cancellation',
  'Out of stock / harvest unavailable',
  'Payment not received within window',
  'Duplicate order',
];

const BUYER_REASONS = [
  'Need to change items or quantities',
  'Delivery timing changed',
  'Duplicate order',
  'Ordered by mistake',
];

export function CancelOrderModal({
  isOpen,
  onClose,
  orderId,
  role,
  paymentStatus,
  onConfirm,
}: CancelOrderModalProps) {
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setReason('');
      setSubmitting(false);
    }
  }, [isOpen]);

  const quickReasons = role === 'admin' ? ADMIN_REASONS : BUYER_REASONS;
  const hasRecordedPayment =
    Boolean(paymentStatus) && paymentStatus !== 'Unpaid';
  const isReasonMissing = role === 'admin' && !reason.trim();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || isReasonMissing) return;
    setSubmitting(true);
    try {
      await onConfirm(reason.trim());
      onClose();
    } catch {
      // Error toast is handled by caller
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={submitting ? () => {} : onClose}
      title={`Cancel Order ${orderId}`}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-[13.5px] text-ink-secondary leading-relaxed">
          {role === 'admin'
            ? 'Cancelling this consignment permanently locks milestone, logistics, and payment updates and notifies the buyer via portal and email.'
            : 'Cancelling this order stops fulfillment and notifies NYULI Operations. You can reorder the same items later if needed.'}
        </p>

        {role === 'admin' && hasRecordedPayment && (
          <div className="bg-amber-50 border border-amber-200 rounded p-3.5 flex items-start gap-2.5 text-[12.5px] text-amber-900">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <div>
              <p className="font-semibold">
                Payment status is currently &ldquo;{paymentStatus}&rdquo;
              </p>
              <p className="mt-0.5 text-amber-800">
                Cancelling marks the order as Cancelled but does not automatically issue a refund. Coordinate any refund or credit reconciliation separately.
              </p>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <p className="text-[12px] font-medium text-ink-secondary">
            Quick reasons
          </p>
          <div className="flex flex-wrap gap-1.5">
            {quickReasons.map((preset) => {
              const active = reason.trim() === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setReason(preset)}
                  className={`text-[12px] px-2.5 py-1 rounded border transition-colors cursor-pointer ${
                    active
                      ? 'border-red-300 bg-red-50 text-red-800 font-medium'
                      : 'border-hairline bg-offwhite text-ink-secondary hover:text-ink hover:border-ink/30'
                  }`}
                >
                  {preset}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-[12.5px] font-medium text-ink mb-1">
            Cancellation Reason {role === 'admin' ? '*' : '(Optional)'}
          </label>
          <textarea
            rows={3}
            maxLength={500}
            required={role === 'admin'}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              role === 'admin'
                ? 'Provide a clear reason visible to the buyer and recorded in the audit log...'
                : 'Optional note for NYULI Operations...'
            }
            className="input-field"
          />
          <p className="text-[11px] text-ink-secondary mt-1">
            Recorded on the order timeline and immutable audit log.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-hairline">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="px-4 py-2 text-[13px] font-medium text-ink-secondary hover:text-ink border border-hairline rounded bg-white hover:bg-offwhite transition-colors disabled:opacity-50 cursor-pointer"
          >
            Keep Order
          </button>
          <button
            type="submit"
            disabled={submitting || isReasonMissing}
            className="px-4 py-2 text-[13px] font-medium text-white bg-red-700 hover:bg-red-800 rounded transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Cancelling...</span>
              </>
            ) : (
              <>
                <XCircle className="w-3.5 h-3.5" />
                <span>Confirm Cancellation</span>
              </>
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}
