'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { usePlatformStore } from '@/lib/store';
import { api } from '@/lib/api';
import { DEFAULT_CONTACT_INFO } from '@/lib/default-content';
import { INCOTERMS } from '@/lib/constants';
import {
  MapPin,
  Mail,
  Phone,
  Clock,
  Anchor,
  CheckCircle2,
  Send,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Loader2,
} from 'lucide-react';

const VOLUME_UNITS = [
  'Cartons (10kg)',
  'Cartons (5kg)',
  'Metric Tons (MT)',
  '20ft Reefer Container',
  '40ft Reefer Container',
  'Pallets',
] as const;

const DELIVERY_TERM_OPTIONS = [
  'Ghana Domestic Road Delivery',
  ...INCOTERMS,
] as const;

interface SubmittedSummary {
  id?: string;
  name: string;
  email: string;
  product: string;
  quantity: string;
  unit: string;
  incoterm: string;
}

export default function ContactPage() {
  const { products, siteContent, syncFromBackend } = usePlatformStore();

  useEffect(() => {
    if (products.length === 0) {
      syncFromBackend().catch(() => {});
    }
  }, [products.length, syncFromBackend]);

  const contact = siteContent.contact_info?.content_data || DEFAULT_CONTACT_INFO;
  const publicProducts = useMemo(
    () => products.filter((p) => p.publishedPublic),
    [products]
  );

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [countryPort, setCountryPort] = useState('');
  const [productName, setProductName] = useState('');
  const [volume, setVolume] = useState('500');
  const [unit, setUnit] = useState<string>(VOLUME_UNITS[0]);
  const [incoterm, setIncoterm] = useState<string>(DELIVERY_TERM_OPTIONS[0]);
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedSummary, setSubmittedSummary] = useState<SubmittedSummary | null>(null);

  const effectiveProduct =
    productName || publicProducts[0]?.name || 'Custom / Multiple Products';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedCompany = company.trim();
    const trimmedDestination = countryPort.trim();
    const trimmedVolume = volume.trim() || '500';
    const trimmedNotes = notes.trim();

    if (!trimmedName || !trimmedEmail || !trimmedCompany || !trimmedDestination) {
      setErrorMessage('Please complete all required fields before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.inquiries.create({
        name: trimmedName,
        email: trimmedEmail,
        company: trimmedCompany,
        country: trimmedDestination,
        product: effectiveProduct,
        quantity: trimmedVolume,
        unit,
        incoterm,
        message: trimmedNotes,
      });

      setSubmittedSummary({
        id: created?.id,
        name: trimmedName,
        email: trimmedEmail,
        product: effectiveProduct,
        quantity: trimmedVolume,
        unit,
        incoterm,
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Unable to submit your quotation request right now. Please try again or email our trade desk directly.';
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
    setCountryPort('');
    setVolume('500');
    setNotes('');
  };

  const phoneHref = `tel:${(contact.phone || '').replace(/[^\d+]/g, '')}`;

  return (
    <div className="min-h-screen bg-white text-ink flex flex-col w-full max-w-full overflow-x-clip">
      <PublicHeader />

      <main className="flex-1 w-full max-w-full overflow-x-clip">
        {/* Page Hero */}
        <section className="relative min-h-[480px] lg:min-h-[520px] flex items-center bg-forest-dark text-white overflow-hidden pt-28 pb-16 sm:py-18 lg:py-24">
          <img
            src="https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1800&q=85"
            alt="NYULI Foods commercial trade logistics and export operations"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#06180F]/95 via-[#06180F]/80 to-[#06180F]/45" />

          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10 relative z-10 w-full">
            <div className="max-w-[720px]">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-xs border border-white/20 rounded text-[12px] font-medium text-gold mb-4">
                <span>Wholesale &amp; Export Inquiries &bull; Ghana Operations</span>
              </div>
              <h1 className="font-heading font-semibold text-[34px] sm:text-[46px] leading-[1.12] mb-4">
                Let&apos;s Discuss Your Produce Sourcing Requirements.
              </h1>
              <p className="text-[16px] text-white/90 leading-relaxed">
                Connect with our commercial team for Ghana domestic wholesale orders, international export proforma quotations, container lead times, and custom packaging specifications.
              </p>
            </div>
          </div>
        </section>

        {/* Content Section: Form + Contact Details */}
        <section className="py-16 lg:py-24 bg-white">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
              {/* Left Column: Quotation Form */}
              <div className="lg:col-span-7 reveal-left">
                <div className="border border-hairline rounded bg-offwhite p-6 sm:p-8">
                  <div className="mb-6">
                    <h2 className="font-heading font-semibold text-[22px] sm:text-[26px] text-ink">
                      Request a Wholesale or Export Quotation
                    </h2>
                    <p className="text-[14px] text-ink-muted mt-1">
                      Share your consignment parameters and our commercial desk will prepare formal proforma pricing.
                    </p>
                  </div>

                  {submittedSummary ? (
                    <div className="bg-white border border-hairline rounded p-8 text-center space-y-4">
                      <div className="w-12 h-12 rounded-full bg-sage text-forest mx-auto flex items-center justify-center">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <h3 className="font-heading font-semibold text-[20px] text-ink">
                        Quotation Request Received
                      </h3>
                      {submittedSummary.id && (
                        <p className="text-[12px] font-mono text-ink-secondary">
                          Reference: <span className="font-semibold text-forest">{submittedSummary.id}</span>
                        </p>
                      )}
                      <p className="text-[14px] text-ink-muted max-w-[480px] mx-auto leading-relaxed">
                        Thank you, <strong className="text-ink">{submittedSummary.name}</strong>. We have logged your inquiry for{' '}
                        <strong className="text-ink">
                          {submittedSummary.quantity} {submittedSummary.unit} of {submittedSummary.product}
                        </strong>{' '}
                        under <strong className="text-forest">{submittedSummary.incoterm}</strong> terms. A confirmation email has been dispatched to{' '}
                        <strong className="text-forest">{submittedSummary.email}</strong>, and our trade desk has been alerted.
                      </p>
                      <button
                        type="button"
                        onClick={resetForm}
                        className="px-4 py-2 rounded border border-hairline text-ink hover:bg-offwhite text-[13px] font-medium transition-colors cursor-pointer"
                      >
                        Submit Another Inquiry
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                      {errorMessage && (
                        <div
                          role="alert"
                          className="p-3.5 rounded bg-red-50 border border-red-200 text-red-800 text-[13px] flex items-start gap-2.5"
                        >
                          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                          <span>{errorMessage}</span>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="rfq-name" className="block text-[12.5px] font-medium text-ink mb-1">
                            Contact Name *
                          </label>
                          <input
                            id="rfq-name"
                            type="text"
                            required
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Full name"
                            className="input-field"
                          />
                        </div>
                        <div>
                          <label htmlFor="rfq-email" className="block text-[12.5px] font-medium text-ink mb-1">
                            Business Email *
                          </label>
                          <input
                            id="rfq-email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="name@company.com"
                            className="input-field"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="rfq-company" className="block text-[12.5px] font-medium text-ink mb-1">
                            Company Name *
                          </label>
                          <input
                            id="rfq-company"
                            type="text"
                            required
                            value={company}
                            onChange={(e) => setCompany(e.target.value)}
                            placeholder="e.g. Atlantic Food Imports"
                            className="input-field"
                          />
                        </div>
                        <div>
                          <label htmlFor="rfq-destination" className="block text-[12.5px] font-medium text-ink mb-1">
                            Destination City / Port &amp; Country *
                          </label>
                          <input
                            id="rfq-destination"
                            type="text"
                            required
                            value={countryPort}
                            onChange={(e) => setCountryPort(e.target.value)}
                            placeholder="e.g. Accra, Ghana or Rotterdam, Netherlands"
                            className="input-field"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="rfq-product" className="block text-[12.5px] font-medium text-ink mb-1">
                            Produce *
                          </label>
                          <select
                            id="rfq-product"
                            value={effectiveProduct}
                            onChange={(e) => setProductName(e.target.value)}
                            className="input-field"
                          >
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

                        <div>
                          <label htmlFor="rfq-incoterm" className="block text-[12.5px] font-medium text-ink mb-1">
                            Delivery / Incoterm Preference
                          </label>
                          <select
                            id="rfq-incoterm"
                            value={incoterm}
                            onChange={(e) => setIncoterm(e.target.value)}
                            className="input-field"
                          >
                            {DELIVERY_TERM_OPTIONS.map((term) => (
                              <option key={term} value={term}>
                                {term}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="rfq-volume" className="block text-[12.5px] font-medium text-ink mb-1">
                            Estimated Volume *
                          </label>
                          <input
                            id="rfq-volume"
                            type="text"
                            required
                            value={volume}
                            onChange={(e) => setVolume(e.target.value)}
                            placeholder="e.g. 500"
                            className="input-field"
                          />
                        </div>
                        <div>
                          <label htmlFor="rfq-unit" className="block text-[12.5px] font-medium text-ink mb-1">
                            Unit of Measure
                          </label>
                          <select
                            id="rfq-unit"
                            value={unit}
                            onChange={(e) => setUnit(e.target.value)}
                            className="input-field"
                          >
                            {VOLUME_UNITS.map((u) => (
                              <option key={u} value={u}>
                                {u}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="rfq-notes" className="block text-[12.5px] font-medium text-ink mb-1">
                          Consignment Specifications &amp; Commercial Notes
                        </label>
                        <textarea
                          id="rfq-notes"
                          rows={3}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Provide target delivery dates, private label packaging requirements, or pallet configuration preferences..."
                          className="input-field"
                        />
                      </div>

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
                            <span>Submit Official Quotation Request</span>
                          </>
                        )}
                      </button>
                    </form>
                  )}
                </div>
              </div>

              {/* Right Column: Contact Details & Operations */}
              <div className="lg:col-span-5 space-y-8 reveal-right">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-forest mb-2">
                    Commercial Desk
                  </p>
                  <h3 className="font-heading font-semibold text-[24px] text-ink mb-4">
                    NYULI Commercial Operations
                  </h3>
                  <p className="text-[14.5px] text-ink-muted leading-relaxed">
                    Our trade representatives handle wholesale accounts across Ghana, export contract scheduling, sample shipments, and compliance documentation.
                  </p>
                </div>

                <div className="space-y-4 border-t border-hairline pt-6">
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded bg-offwhite border border-hairline flex items-center justify-center text-forest shrink-0">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[13.5px] font-semibold text-ink">Headquarters &amp; Operations</p>
                      <p className="text-[13px] text-ink-muted">
                        {contact.processingPlantAddress || 'Accra, Ghana'}
                      </p>
                    </div>
                  </div>

                  {contact.coastalHubAddress && (
                    <div className="flex items-start gap-3.5">
                      <div className="w-9 h-9 rounded bg-offwhite border border-hairline flex items-center justify-center text-forest shrink-0">
                        <Anchor className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[13.5px] font-semibold text-ink">Export &amp; Logistics Hub</p>
                        <p className="text-[13px] text-ink-muted">{contact.coastalHubAddress}</p>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded bg-offwhite border border-hairline flex items-center justify-center text-forest shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[13.5px] font-semibold text-ink">Trade Desk Email</p>
                      <a
                        href={`mailto:${contact.email || 'sales@nyulifoods.com'}`}
                        className="text-[13px] text-forest hover:underline"
                      >
                        {contact.email || 'sales@nyulifoods.com'}
                      </a>
                    </div>
                  </div>

                  {contact.phone && (
                    <div className="flex items-start gap-3.5">
                      <div className="w-9 h-9 rounded bg-offwhite border border-hairline flex items-center justify-center text-forest shrink-0">
                        <Phone className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-[13.5px] font-semibold text-ink">Direct Telephone</p>
                        <a href={phoneHref} className="text-[13px] text-forest hover:underline">
                          {contact.phone}
                        </a>
                      </div>
                    </div>
                  )}

                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded bg-offwhite border border-hairline flex items-center justify-center text-forest shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[13.5px] font-semibold text-ink">Trade Desk Hours</p>
                      <p className="text-[13px] text-ink-muted">Monday &ndash; Friday, 08:00 &ndash; 17:00 GMT</p>
                    </div>
                  </div>
                </div>

                {/* Buyer Portal Box */}
                <div className="bg-sage/40 border border-forest/20 rounded p-6">
                  <div className="flex items-center gap-2 text-forest font-semibold text-[14.5px] mb-1">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Existing Verified Buyers</span>
                  </div>
                  <p className="text-[13px] text-ink-muted mb-4">
                    Already registered? Track active consignments, view shipment milestones, and download official trade documents directly inside the buyer portal.
                  </p>
                  <Link
                    href="/login"
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-forest hover:underline"
                  >
                    <span>Sign in to Buyer Portal</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
