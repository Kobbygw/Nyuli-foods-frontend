'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { usePlatformStore } from '@/lib/store';
import { api } from '@/lib/api';
import { DOMESTIC_DELIVERY_METHODS, INCOTERMS } from '@/lib/constants';
import { AccountType, MarketType } from '@/types';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Globe,
  Loader2,
  Send,
  Truck,
  User as UserIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const DOMESTIC_UNITS = [
  'Cartons (10kg)',
  'Cartons (5kg)',
  'Crates / Sacks',
  'Metric Tons (MT)',
  'Pallets',
] as const;

const INTERNATIONAL_UNITS = [
  'Cartons (10kg)',
  'Cartons (5kg)',
  'Metric Tons (MT)',
  '20ft Reefer Container',
  '40ft Reefer Container',
  'Pallets',
] as const;

interface SubmittedSummary {
  id?: string;
  marketType: MarketType;
  name: string;
  email: string;
  product: string;
  quantity: string;
  unit: string;
  deliveryMethod: string;
}

export interface QuoteRequestFormProps {
  /** If provided, locks the quote to a specific product (used in product modals). */
  fixedProductName?: string;
  /** Optional pre-selected product name (e.g. seasonal crop allocation inquiry). */
  defaultProductName?: string;
  /** Compact spacing for modal dialogs. */
  compact?: boolean;
  /** Optional cancel button handler (shown in modals). */
  onCancel?: () => void;
  /** Optional done handler after submission (shown in modals). */
  onDone?: () => void;
}

export function QuoteRequestForm({
  fixedProductName,
  defaultProductName,
  compact = false,
  onCancel,
  onDone,
}: QuoteRequestFormProps) {
  const { products, deliveryMethods, syncFromBackend } = usePlatformStore();

  useEffect(() => {
    if (deliveryMethods.length === 0 || (!fixedProductName && products.length === 0)) {
      syncFromBackend().catch(() => {});
    }
  }, [deliveryMethods.length, products.length, fixedProductName, syncFromBackend]);

  const publicProducts = useMemo(
    () => products.filter((p) => p.publishedPublic),
    [products]
  );

  const [marketType, setMarketType] = useState<MarketType>('domestic');
  const [accountType, setAccountType] = useState<AccountType>('individual');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [destination, setDestination] = useState('');
  const [productName, setProductName] = useState(defaultProductName || '');
  const [volume, setVolume] = useState('100');
  const [unit, setUnit] = useState<string>(DOMESTIC_UNITS[0]);
  const [selectedDeliveryMethod, setSelectedDeliveryMethod] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedSummary, setSubmittedSummary] = useState<SubmittedSummary | null>(null);

  // Live active delivery methods configured in Admin Settings for the chosen market & buyer type
  const liveMarketMethods = useMemo(
    () =>
      deliveryMethods.filter((m) => {
        if (!m.isActive || m.marketType !== marketType) return false;
        const audience = m.eligibleAccountTypes || 'all';
        return audience === 'all' || audience === accountType;
      }),
    [deliveryMethods, marketType, accountType]
  );

  const deliveryOptions = useMemo(() => {
    if (liveMarketMethods.length > 0) {
      return liveMarketMethods.map((m) => ({
        value: m.name,
        label: m.estimatedWindow ? `${m.name} (${m.estimatedWindow})` : m.name,
        description: m.description,
        feeStructure: m.feeStructure,
      }));
    }
    const fallbackList =
      marketType === 'domestic' ? DOMESTIC_DELIVERY_METHODS : INCOTERMS;
    return fallbackList.map((name) => ({
      value: name,
      label: name,
      description: '',
      feeStructure: '',
    }));
  }, [liveMarketMethods, marketType]);

  const effectiveDeliveryMethod =
    deliveryOptions.find((o) => o.value === selectedDeliveryMethod)?.value ||
    deliveryOptions[0]?.value ||
    '';

  const activeDeliveryMeta = deliveryOptions.find(
    (o) => o.value === effectiveDeliveryMethod
  );

  const unitOptions =
    marketType === 'domestic' ? DOMESTIC_UNITS : INTERNATIONAL_UNITS;
  const effectiveUnit = (unitOptions as readonly string[]).includes(unit)
    ? unit
    : unitOptions[0];

  const effectiveProduct =
    fixedProductName ||
    productName ||
    publicProducts[0]?.name ||
    'Custom / Multiple Products';

  const handleMarketSwitch = (nextMarket: MarketType) => {
    if (nextMarket === marketType) return;
    setMarketType(nextMarket);
    setSelectedDeliveryMethod('');
    setDestination('');
    setVolume(nextMarket === 'domestic' ? '100' : '500');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedCompany = company.trim();
    const trimmedDestination = destination.trim();
    const trimmedVolume = volume.trim() || (marketType === 'domestic' ? '100' : '500');
    const trimmedNotes = notes.trim();

    if (
      !trimmedName ||
      !trimmedEmail ||
      !trimmedDestination ||
      (accountType === 'company' && !trimmedCompany)
    ) {
      setErrorMessage('Please complete all required fields before submitting.');
      return;
    }

    const formattedDestination =
      marketType === 'domestic' && !trimmedDestination.toLowerCase().includes('ghana')
        ? `${trimmedDestination}, Ghana`
        : trimmedDestination;

    setSubmitting(true);
    try {
      const created = await api.inquiries.create({
        name: trimmedName,
        email: trimmedEmail,
        company: accountType === 'company' ? trimmedCompany : 'Individual',
        country: formattedDestination,
        product: effectiveProduct,
        quantity: trimmedVolume,
        unit: effectiveUnit,
        incoterm: effectiveDeliveryMethod,
        message: trimmedNotes,
      });

      setSubmittedSummary({
        id: created?.id,
        marketType,
        name: trimmedName,
        email: trimmedEmail,
        product: effectiveProduct,
        quantity: trimmedVolume,
        unit: effectiveUnit,
        deliveryMethod: effectiveDeliveryMethod,
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Unable to submit your quotation request right now. Please try again or email sales@nyulifoods.com.';
      setErrorMessage(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmittedSummary(null);
    setErrorMessage(null);
    setFullName('');
    setEmail('');
    setCompany('');
    setDestination('');
    setNotes('');
  };

  if (submittedSummary) {
    return (
      <div
        className={cn(
          'bg-white text-center space-y-3.5',
          compact ? 'py-5 px-2' : 'border border-hairline rounded p-8'
        )}
      >
        <div className="w-12 h-12 rounded-full bg-sage text-forest mx-auto flex items-center justify-center">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h3 className="font-heading font-semibold text-[19px] text-ink">
          Quotation Request Received
        </h3>
        {submittedSummary.id && (
          <p className="text-[12px] font-mono text-ink-secondary">
            Reference:{' '}
            <span className="font-semibold text-forest">{submittedSummary.id}</span>
          </p>
        )}
        <p className="text-[13.5px] text-ink-muted max-w-[460px] mx-auto leading-relaxed">
          Thank you, <strong className="text-ink">{submittedSummary.name}</strong>. We have logged
          your{' '}
          <strong className="text-ink">
            {submittedSummary.marketType === 'domestic'
              ? 'Ghana Domestic'
              : 'International Export'}
          </strong>{' '}
          request for{' '}
          <strong className="text-ink">
            {submittedSummary.quantity} {submittedSummary.unit} of {submittedSummary.product}
          </strong>{' '}
          via <strong className="text-forest">{submittedSummary.deliveryMethod}</strong>. A
          confirmation email has been sent to{' '}
          <strong className="text-forest">{submittedSummary.email}</strong>.
        </p>
        <div className="pt-2 flex items-center justify-center gap-2.5">
          {onDone ? (
            <button
              type="button"
              onClick={onDone}
              className="bg-forest hover:bg-forest-dark text-white text-[13px] font-medium px-5 py-2 rounded transition-colors cursor-pointer"
            >
              Done
            </button>
          ) : (
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 rounded border border-hairline text-ink hover:bg-offwhite text-[13px] font-medium transition-colors cursor-pointer"
            >
              Submit Another Inquiry
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={cn(compact ? 'space-y-3.5' : 'space-y-4')}>
      {errorMessage && (
        <div
          role="alert"
          className="p-3 rounded bg-red-50 border border-red-200 text-red-800 text-[12.5px] flex items-start gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Buyer Type & Market Channel Switchers */}
      <div className={cn('grid grid-cols-1 sm:grid-cols-2', compact ? 'gap-3' : 'gap-4')}>
        <div>
          <span className="block text-[12px] font-medium text-ink mb-1.5">
            Ordering As *
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setAccountType('individual')}
              className={cn(
                'flex items-center justify-center gap-1.5 px-2.5 py-2 rounded border text-[12.5px] font-medium transition-colors cursor-pointer',
                accountType === 'individual'
                  ? 'bg-forest text-white border-forest shadow-2xs'
                  : 'bg-white text-ink border-hairline hover:border-forest/50'
              )}
            >
              <UserIcon className="w-3.5 h-3.5 shrink-0" />
              <span>Individual</span>
            </button>
            <button
              type="button"
              onClick={() => setAccountType('company')}
              className={cn(
                'flex items-center justify-center gap-1.5 px-2.5 py-2 rounded border text-[12.5px] font-medium transition-colors cursor-pointer',
                accountType === 'company'
                  ? 'bg-forest text-white border-forest shadow-2xs'
                  : 'bg-white text-ink border-hairline hover:border-forest/50'
              )}
            >
              <Building2 className="w-3.5 h-3.5 shrink-0" />
              <span>Company</span>
            </button>
          </div>
        </div>

        <div>
          <span className="block text-[12px] font-medium text-ink mb-1.5">
            Delivery Market *
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => handleMarketSwitch('domestic')}
              className={cn(
                'flex items-center justify-center gap-1.5 px-2.5 py-2 rounded border text-[12.5px] font-medium transition-colors cursor-pointer',
                marketType === 'domestic'
                  ? 'bg-forest text-white border-forest shadow-2xs'
                  : 'bg-white text-ink border-hairline hover:border-forest/50'
              )}
            >
              <Truck className="w-3.5 h-3.5 shrink-0" />
              <span>Ghana</span>
            </button>
            <button
              type="button"
              onClick={() => handleMarketSwitch('international')}
              className={cn(
                'flex items-center justify-center gap-1.5 px-2.5 py-2 rounded border text-[12.5px] font-medium transition-colors cursor-pointer',
                marketType === 'international'
                  ? 'bg-forest text-white border-forest shadow-2xs'
                  : 'bg-white text-ink border-hairline hover:border-forest/50'
              )}
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span>International</span>
            </button>
          </div>
        </div>
      </div>

      {/* Contact Identity */}
      <div className={cn('grid grid-cols-1 sm:grid-cols-2', compact ? 'gap-3' : 'gap-4')}>
        <div>
          <label className="block text-[12px] font-medium text-ink mb-1">
            {accountType === 'individual' ? 'Full Name *' : 'Contact Name *'}
          </label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Full name"
            className="input-field"
          />
        </div>
        <div>
          <label className="block text-[12px] font-medium text-ink mb-1">
            {accountType === 'individual' ? 'Email Address *' : 'Business Email *'}
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={accountType === 'individual' ? 'you@email.com' : 'name@company.com'}
            className="input-field"
          />
        </div>
      </div>

      {/* Company (only for Company accounts) + Market-Adaptive Destination */}
      <div
        className={cn(
          'grid grid-cols-1',
          accountType === 'company' && 'sm:grid-cols-2',
          compact ? 'gap-3' : 'gap-4'
        )}
      >
        {accountType === 'company' && (
          <div>
            <label className="block text-[12px] font-medium text-ink mb-1">
              Company / Business *
            </label>
            <input
              type="text"
              required
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder={
                marketType === 'domestic'
                  ? 'e.g. Kumasi Fresh Foods Ltd'
                  : 'e.g. Atlantic Food Imports'
              }
              className="input-field"
            />
          </div>
        )}
        <div>
          <label className="block text-[12px] font-medium text-ink mb-1">
            {marketType === 'domestic'
              ? 'Delivery City & Region (Ghana) *'
              : accountType === 'individual'
              ? 'Delivery City & Country *'
              : 'Destination Port & Country *'}
          </label>
          <input
            type="text"
            required
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder={
              marketType === 'domestic'
                ? 'e.g. Kumasi, Ashanti or Accra'
                : accountType === 'individual'
                ? 'e.g. London, UK or New York, USA'
                : 'e.g. Rotterdam, Netherlands'
            }
            className="input-field"
          />
        </div>
      </div>

      {/* Product (when not fixed) + Live System Delivery Method */}
      <div
        className={cn(
          'grid grid-cols-1',
          !fixedProductName && 'sm:grid-cols-2',
          compact ? 'gap-3' : 'gap-4'
        )}
      >
        {!fixedProductName && (
          <div>
            <label className="block text-[12px] font-medium text-ink mb-1">
              Produce *
            </label>
            <select
              value={effectiveProduct}
              onChange={(e) => setProductName(e.target.value)}
              className="input-field cursor-pointer"
            >
              {defaultProductName &&
                !publicProducts.some((p) => p.name === defaultProductName) && (
                  <option value={defaultProductName}>{defaultProductName}</option>
                )}
              {publicProducts.map((p) => (
                <option key={p.id} value={p.name}>
                  {p.name}
                </option>
              ))}
              <option value="Custom / Multiple Products">
                Custom / Multiple Products
              </option>
            </select>
          </div>
        )}

        <div>
          <label className="block text-[12px] font-medium text-ink mb-1">
            {marketType === 'domestic'
              ? 'Preferred Delivery Method *'
              : 'Export Delivery / Freight Method *'}
          </label>
          <select
            value={effectiveDeliveryMethod}
            onChange={(e) => setSelectedDeliveryMethod(e.target.value)}
            className="input-field cursor-pointer"
          >
            {deliveryOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          {activeDeliveryMeta &&
            (activeDeliveryMeta.description || activeDeliveryMeta.feeStructure) && (
              <p className="text-[11.5px] text-ink-secondary mt-1 leading-snug">
                {[activeDeliveryMeta.description, activeDeliveryMeta.feeStructure]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
        </div>
      </div>

      {/* Volume + Unit */}
      <div className={cn('grid grid-cols-1 sm:grid-cols-2', compact ? 'gap-3' : 'gap-4')}>
        <div>
          <label className="block text-[12px] font-medium text-ink mb-1">
            Estimated Volume *
          </label>
          <input
            type="text"
            required
            value={volume}
            onChange={(e) => setVolume(e.target.value)}
            placeholder={marketType === 'domestic' ? 'e.g. 100' : 'e.g. 500'}
            className="input-field"
          />
        </div>
        <div>
          <label className="block text-[12px] font-medium text-ink mb-1">
            Unit of Measure
          </label>
          <select
            value={effectiveUnit}
            onChange={(e) => setUnit(e.target.value)}
            className="input-field cursor-pointer"
          >
            {unitOptions.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Notes */}
      <div>
        <label className="block text-[12px] font-medium text-ink mb-1">
          Packaging, Delivery Schedule &amp; Notes
        </label>
        <textarea
          rows={compact ? 2 : 3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={
            marketType === 'domestic'
              ? 'Share preferred delivery dates, cold-storage instructions, or packaging needs...'
              : 'Provide target discharge dates, private label packaging requirements, or pallet configuration preferences...'
          }
          className="input-field"
        />
      </div>

      {/* Actions */}
      {onCancel ? (
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-hairline">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded border border-hairline text-ink hover:bg-offwhite text-[13px] font-medium transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="bg-forest hover:bg-forest-dark text-white text-[13px] font-medium px-5 py-2 rounded transition-colors inline-flex items-center gap-1.5 shadow-xs disabled:opacity-60 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Submitting...</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>Send Quote Request</span>
              </>
            )}
          </button>
        </div>
      ) : (
        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-forest hover:bg-forest-dark text-white font-medium py-3 rounded text-[14px] transition-colors flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Submitting Quotation Request...</span>
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              <span>Submit Quotation Request</span>
            </>
          )}
        </button>
      )}
    </form>
  );
}
