'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, Phone, MapPin, Anchor, ExternalLink, Shield } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Logo } from '@/components/ui/Logo';
import { usePlatformStore } from '@/lib/store';
import { DEFAULT_CONTACT_INFO } from '@/lib/default-content';

export function PublicFooter() {
  const [legalModalType, setLegalModalType] = useState<'privacy' | 'terms' | null>(null);
  const siteContent = usePlatformStore((s) => s.siteContent);
  const contact = siteContent.contact_info?.content_data || DEFAULT_CONTACT_INFO;

  return (
    <>
      <footer className="bg-[#091F15] text-white pt-16 lg:pt-20 pb-12 border-t border-forest-dark">
        <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8 pb-14 border-b border-white/10">
            {/* Column 1: Brand & Mission */}
            <div className="lg:col-span-4 space-y-4">
              <Logo variant="on-dark" size="lg" href="/" />
              <p className="text-[13.5px] leading-relaxed text-white/70 max-w-[340px]">
                Connecting Ghanaian agricultural potential with global food markets. Processing, precision cutting, and packaging produce at origin to reduce post-harvest losses and deliver commercial reliability.
              </p>
              <div className="flex items-center gap-2 text-[12.5px] text-gold pt-1">
                <Shield className="w-4 h-4 shrink-0" />
                <span>Export Compliance: FDA Ghana &bull; PPRSD Phytosanitary</span>
              </div>
            </div>

            {/* Column 2: Navigation Links */}
            <div className="lg:col-span-2 space-y-3">
              <p className="font-heading font-semibold text-[13px] uppercase tracking-[0.1em] text-gold">
                Company
              </p>
              <ul className="space-y-2 text-[13.5px] text-white/75">
                <li>
                  <Link href="/about" className="hover:text-white transition-colors">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href="/products" className="hover:text-white transition-colors">
                    Produce Catalog
                  </Link>
                </li>
                <li>
                  <Link href="/sustainability" className="hover:text-white transition-colors">
                    Sustainability
                  </Link>
                </li>
                <li>
                  <Link href="/food-safety" className="hover:text-white transition-colors">
                    Food Safety &amp; QA
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-white transition-colors">
                    Export Inquiries
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 3: Commercial Trade Portals */}
            <div className="lg:col-span-3 space-y-3">
              <p className="font-heading font-semibold text-[13px] uppercase tracking-[0.1em] text-gold">
                B2B Trade Desk
              </p>
              <ul className="space-y-2 text-[13.5px] text-white/75">
                <li>
                  <Link href="/login" className="hover:text-white transition-colors flex items-center gap-1.5">
                    <span>Buyer Portal Login</span>
                    <ExternalLink className="w-3.5 h-3.5 text-white/40" />
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="hover:text-white transition-colors">
                    Register as Verified Buyer
                  </Link>
                </li>
                <li>
                  <Link href="/portal/catalog" className="hover:text-white transition-colors">
                    Wholesale Order Desk
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModalType('privacy')}
                    className="hover:text-white transition-colors text-left"
                  >
                    Privacy &amp; Data Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalModalType('terms')}
                    className="hover:text-white transition-colors text-left"
                  >
                    Export Sales Conditions
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 4: Contact & Operations */}
            <div className="lg:col-span-3 space-y-3">
              <p className="font-heading font-semibold text-[13px] uppercase tracking-[0.1em] text-gold">
                Operations &amp; Port
              </p>
              <div className="space-y-2.5 text-[13px] text-white/75">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                  <span>{contact.coastalHubAddress || 'Port of Tema Export Cold Storage Facility, Greater Accra, Ghana'}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Anchor className="w-4 h-4 text-gold shrink-0" />
                  <span>Discharge Origin: Port of Tema (GH TEM)</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-gold shrink-0" />
                  <a href={`mailto:${contact.email || 'sales@nyulifoods.com'}`} className="hover:text-white transition-colors">
                    {contact.email || 'sales@nyulifoods.com'}
                  </a>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-gold shrink-0" />
                  <a href={`tel:${(contact.phone || '+233 30 200 0000').replace(/[^0-9+]/g, '')}`} className="hover:text-white transition-colors">
                    {contact.phone || '+233 30 200 0000'}
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Sub-Footer Copyright Strip */}
          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-[12px] text-white/60 gap-4">
            <p>&copy; 2026 NYULI Foods Ltd. All rights reserved.</p>
            <p className="flex items-center gap-2">
              <span>Origin Value Addition</span>
              <span>&bull;</span>
              <span>Accra, Republic of Ghana</span>
            </p>
          </div>
        </div>
      </footer>

      {/* Legal Modals */}
      <Modal
        isOpen={legalModalType !== null}
        onClose={() => setLegalModalType(null)}
        title={legalModalType === 'privacy' ? 'Privacy & Data Protection Policy' : 'Commercial Export Terms & Conditions'}
      >
        {legalModalType === 'privacy' ? (
          <div className="space-y-3 text-[14px] text-ink-muted leading-relaxed">
            <p>
              NYULI Foods Ltd. (&quot;NYULI Foods&quot;) is committed to handling buyer and commercial trade inquiry data responsibly in accordance with the Data Protection Act, 2012 (Act 843) of Ghana and applicable international business standards.
            </p>
            <h4 className="font-heading font-semibold text-ink text-[15px] pt-2">Data Collection &amp; Use</h4>
            <p>
              Information collected through our export inquiry forms and buyer verification portals (including company registration, tax identifiers, contact details, and port delivery preferences) is used strictly for commercial quotation, KYC compliance, bill of lading issuance, and export logistics management.
            </p>
            <h4 className="font-heading font-semibold text-ink text-[15px] pt-2">Security &amp; Confidentiality</h4>
            <p>
              We do not sell, lease, or monetize client trade data. Commercial documents, letters of credit, and purchase orders are held securely within restricted enterprise systems.
            </p>
          </div>
        ) : (
          <div className="space-y-3 text-[14px] text-ink-muted leading-relaxed">
            <p>
              All quotations, proforma invoices, and international sales agreements issued by NYULI Foods Ltd. are governed by the following commercial principles:
            </p>
            <h4 className="font-heading font-semibold text-ink text-[15px] pt-2">Incoterms 2020 Compliance</h4>
            <p>
              Quotations are primarily offered on <strong>FOB Port of Tema (Ghana)</strong> or <strong>CIF European / Middle Eastern Discharge Ports</strong>. Risk transfers according to the designated Incoterm 2020 rules upon vessel loading.
            </p>
            <h4 className="font-heading font-semibold text-ink text-[15px] pt-2">Inspection &amp; Quality</h4>
            <p>
              Every export consignment is subject to mandatory inspection by Ghana&apos;s Plant Protection and Regulatory Services Directorate (PPRSD). Official phytosanitary certificates, certificates of origin, and bill of lading are provided per consignment.
            </p>
            <h4 className="font-heading font-semibold text-ink text-[15px] pt-2">Payment Terms</h4>
            <p>
              Standard export terms for new buyers include Irrevocable Confirmed Letter of Credit (LC) at sight or 30% advance deposit with 70% against presentation of clean on-board ocean bill of lading copies.
            </p>
          </div>
        )}
      </Modal>
    </>
  );
}
