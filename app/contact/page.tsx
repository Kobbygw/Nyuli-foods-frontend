'use client';

import React from 'react';
import Link from 'next/link';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { QuoteRequestForm } from '@/components/public/QuoteRequestForm';
import { usePlatformStore } from '@/lib/store';
import { DEFAULT_CONTACT_INFO } from '@/lib/default-content';
import { MapPin, Mail, Phone, Clock, ArrowRight, ShieldCheck } from 'lucide-react';

export default function ContactPage() {
  const siteContent = usePlatformStore((s) => s.siteContent);
  const contact = siteContent.contact_info?.content_data || DEFAULT_CONTACT_INFO;
  const phoneHref = `tel:${(contact.phone || DEFAULT_CONTACT_INFO.phone).replace(/[^\d+]/g, '')}`;

  return (
    <div className="min-h-screen bg-white text-ink flex flex-col w-full max-w-full overflow-x-clip">
      <PublicHeader />

      <main className="flex-1 w-full max-w-full overflow-x-clip">
        {/* Page Hero */}
        <section className="relative min-h-[480px] lg:min-h-[520px] flex items-center bg-forest-dark text-white overflow-hidden pt-28 pb-16 sm:py-18 lg:py-24">
          <img
            src="https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=1800&q=85"
            alt="NYULI Foods commercial trade logistics and wholesale operations"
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
                Connect with our commercial team for Ghana domestic wholesale orders, international export proforma quotations, delivery lead times, and custom packaging specifications.
              </p>
            </div>
          </div>
        </section>

        {/* Content Section: Form + Contact Details */}
        <section className="py-16 lg:py-24 bg-white">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
              {/* Left Column: Unified Dual-Market Quotation Form */}
              <div className="lg:col-span-7 reveal-left">
                <div className="border border-hairline rounded bg-offwhite p-6 sm:p-8">
                  <div className="mb-6">
                    <h2 className="font-heading font-semibold text-[22px] sm:text-[26px] text-ink">
                      Request a Wholesale or Export Quotation
                    </h2>
                    <p className="text-[14px] text-ink-muted mt-1">
                      Select your delivery market and consignment details—our commercial desk will respond with formal pricing.
                    </p>
                  </div>

                  <QuoteRequestForm />
                </div>
              </div>

              {/* Right Column: Head Office & Contact Details */}
              <div className="lg:col-span-5 space-y-8 reveal-right">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-forest mb-2">
                    Head Office &amp; Contact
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
                    <div className="space-y-0.5">
                      <p className="text-[13.5px] font-semibold text-ink">Head Office &amp; Address</p>
                      <p className="text-[13px] text-ink-muted">
                        {contact.processingPlantAddress || DEFAULT_CONTACT_INFO.processingPlantAddress}
                      </p>
                      <p className="text-[13px] text-ink-muted">
                        {contact.poBox || DEFAULT_CONTACT_INFO.poBox}
                        {(contact.gpsAddress || DEFAULT_CONTACT_INFO.gpsAddress) && (
                          <>
                            {' '}
                            &nbsp;|&nbsp; GPS:{' '}
                            <span className="font-mono text-ink">
                              {contact.gpsAddress || DEFAULT_CONTACT_INFO.gpsAddress}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded bg-offwhite border border-hairline flex items-center justify-center text-forest shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[13.5px] font-semibold text-ink">Direct Telephone</p>
                      <a href={phoneHref} className="text-[13px] text-forest hover:underline">
                        {contact.phone || DEFAULT_CONTACT_INFO.phone}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded bg-offwhite border border-hairline flex items-center justify-center text-forest shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-[13.5px] font-semibold text-ink">Trade Desk Email</p>
                      <a
                        href={`mailto:${contact.email || DEFAULT_CONTACT_INFO.email}`}
                        className="text-[13px] text-forest hover:underline"
                      >
                        {contact.email || DEFAULT_CONTACT_INFO.email}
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
