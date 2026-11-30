'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { usePlatformStore } from '@/lib/store';
import { useToast } from '@/components/ui/Toast';
import { MapPin, Mail, Phone, Clock, Anchor, CheckCircle2, Send, ArrowRight, ShieldCheck } from 'lucide-react';
import { INCOTERMS, PORTS_OF_DESTINATION } from '@/lib/constants';

export default function ContactPage() {
  const { products } = usePlatformStore();
  const { showToast } = useToast();

  const publicProducts = products.filter((p) => p.publishedPublic);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [countryPort, setCountryPort] = useState(PORTS_OF_DESTINATION[0] as string);
  const [productName, setProductName] = useState(publicProducts[0]?.name || 'IQF Frozen Yam Wedges');
  const [volume, setVolume] = useState('500');
  const [incoterm, setIncoterm] = useState<string>(INCOTERMS[0]);
  const [notes, setNotes] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitted(true);
    showToast('Your export quotation request has been received. Our trade desk will respond within 24 hours.');
  };

  return (
    <div className="min-h-screen bg-white text-ink flex flex-col w-full max-w-full overflow-x-clip">
      <PublicHeader />

      <main className="flex-1 w-full max-w-full overflow-x-clip">
        {/* Page Hero */}
        <section className="relative min-h-[480px] lg:min-h-[520px] flex items-center bg-forest-dark text-white overflow-hidden pt-28 pb-16 sm:py-18 lg:py-24">
          <img
            src="https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1800&q=85"
            alt="Port of Tema export terminal and cold chain logistics"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#06180F]/95 via-[#06180F]/80 to-[#06180F]/45" />

          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10 relative z-10 w-full">
            <div className="max-w-[720px]">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-xs border border-white/20 rounded text-[12px] font-medium text-gold mb-4">
                <span>Export Inquiries &bull; Port of Tema Operations</span>
              </div>
              <h1 className="font-heading font-semibold text-[34px] sm:text-[46px] leading-[1.12] mb-4">
                Let&apos;s Discuss Your Produce Sourcing Requirements.
              </h1>
              <p className="text-[16px] text-white/90 leading-relaxed">
                Connect with our Accra operations team to request formal proforma quotations, container lead times, and private label specifications.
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
                      Request an Export Quotation
                    </h2>
                    <p className="text-[14px] text-ink-muted mt-1">
                      Fill out your consignment parameters and our trade desk will prepare proforma pricing.
                    </p>
                  </div>

                  {isSubmitted ? (
                    <div className="bg-white border border-hairline rounded p-8 text-center space-y-4">
                      <div className="w-12 h-12 rounded-full bg-sage text-forest mx-auto flex items-center justify-center">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <h3 className="font-heading font-semibold text-[20px] text-ink">
                        Inquiry Received
                      </h3>
                      <p className="text-[14px] text-ink-muted max-w-[460px] mx-auto leading-relaxed">
                        Thank you, <strong className="text-ink">{fullName}</strong>. We have registered your request for{' '}
                        <strong className="text-ink">
                          {volume} Cartons of {productName}
                        </strong>{' '}
                        under <strong className="text-forest">{incoterm}</strong> terms. Our Accra export desk will contact{' '}
                        <strong className="text-forest">{email}</strong>.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setIsSubmitted(false);
                          setFullName('');
                          setEmail('');
                          setCompany('');
                          setNotes('');
                        }}
                        className="px-4 py-2 rounded border border-hairline text-ink hover:bg-offwhite text-[13px] font-medium transition-colors cursor-pointer"
                      >
                        Submit Another Inquiry
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[12.5px] font-medium text-ink mb-1">
                            Contact Name *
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
                          <label className="block text-[12.5px] font-medium text-ink mb-1">
                            Business Email *
                          </label>
                          <input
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
                          <label className="block text-[12.5px] font-medium text-ink mb-1">
                            Company Name *
                          </label>
                          <input
                            type="text"
                            required
                            value={company}
                            onChange={(e) => setCompany(e.target.value)}
                            placeholder="e.g. Atlantic Food Imports"
                            className="input-field"
                          />
                        </div>
                        <div>
                          <label className="block text-[12.5px] font-medium text-ink mb-1">
                            Destination Port *
                          </label>
                          <input
                            type="text"
                            required
                            value={countryPort}
                            onChange={(e) => setCountryPort(e.target.value)}
                            placeholder="e.g. Rotterdam, Netherlands"
                            className="input-field"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-[12.5px] font-medium text-ink mb-1">
                            Produce *
                          </label>
                          <select
                            value={productName}
                            onChange={(e) => setProductName(e.target.value)}
                            className="input-field"
                          >
                            {publicProducts.map((p) => (
                              <option key={p.id} value={p.name}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[12.5px] font-medium text-ink mb-1">
                            Volume (Cartons) *
                          </label>
                          <input
                            type="text"
                            required
                            value={volume}
                            onChange={(e) => setVolume(e.target.value)}
                            placeholder="e.g. 500"
                            className="input-field"
                          />
                        </div>
                        <div>
                          <label className="block text-[12.5px] font-medium text-ink mb-1">
                            Incoterm Preference
                          </label>
                          <select
                            value={incoterm}
                            onChange={(e) => setIncoterm(e.target.value)}
                            className="input-field"
                          >
                            {INCOTERMS.map((term) => (
                              <option key={term} value={term}>
                                {term}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[12.5px] font-medium text-ink mb-1">
                          Consignment Specifications &amp; Commercial Notes
                        </label>
                        <textarea
                          rows={3}
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder="Provide target discharge dates, private label packaging requirements, or pallet configuration preferences..."
                          className="input-field"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full bg-forest hover:bg-forest-dark text-white font-medium py-3 rounded text-[14px] transition-colors flex items-center justify-center gap-2"
                      >
                        <Send className="w-4 h-4" />
                        <span>Submit Official Export RFQ</span>
                      </button>
                    </form>
                  )}
                </div>
              </div>

              {/* Right Column: Contact Details & Port Operations */}
              <div className="lg:col-span-5 space-y-8 reveal-right">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-forest mb-2">
                    Commercial Desk
                  </p>
                  <h3 className="font-heading font-semibold text-[24px] text-ink mb-4">
                    Accra Export Operations
                  </h3>
                  <p className="text-[14.5px] text-ink-muted leading-relaxed">
                    Our trade representatives are on hand to handle commercial inquiries, contract scheduling, sample shipments, and port documentation.
                  </p>
                </div>

                <div className="space-y-4 border-t border-hairline pt-6">
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded bg-offwhite border border-hairline flex items-center justify-center text-forest shrink-0">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[13.5px] font-semibold text-ink">Headquarters &amp; Export Office</p>
                      <p className="text-[13px] text-ink-muted">Greater Accra Region, Republic of Ghana</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded bg-offwhite border border-hairline flex items-center justify-center text-forest shrink-0">
                      <Anchor className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[13.5px] font-semibold text-ink">Discharge Origin</p>
                      <p className="text-[13px] text-ink-muted">Port of Tema (GH TEM) Reefer Terminal</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded bg-offwhite border border-hairline flex items-center justify-center text-forest shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[13.5px] font-semibold text-ink">Trade Desk Email</p>
                      <a href="mailto:sales@nyulifoods.com" className="text-[13px] text-forest hover:underline">
                        sales@nyulifoods.com
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded bg-offwhite border border-hairline flex items-center justify-center text-forest shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[13.5px] font-semibold text-ink">Direct Telephone</p>
                      <a href="tel:+233302000000" className="text-[13px] text-forest hover:underline">
                        +233 (0) 30 200 0000
                      </a>
                    </div>
                  </div>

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
                    Already registered? Access real-time container shipment tracking, milestone steppers, and ocean bill of lading downloads directly inside the buyer portal.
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
