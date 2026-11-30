'use client';

import React from 'react';
import Link from 'next/link';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { Shield, CheckCircle2, ArrowRight, Anchor, Globe, Award, Sparkles } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-white text-ink flex flex-col w-full max-w-full overflow-x-clip">
      <PublicHeader />

      <main className="flex-1 w-full max-w-full overflow-x-clip">
        {/* Page Hero */}
        <section className="relative min-h-[500px] lg:min-h-[560px] flex items-center bg-forest-dark text-white overflow-hidden pt-28 pb-16 sm:py-20 lg:py-26">
          <img
            src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1800&q=85"
            alt="Ghanaian agricultural landscape and farmland"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#06180F]/95 via-[#06180F]/80 to-[#06180F]/45" />

          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10 relative z-10 w-full">
            <div className="max-w-[760px]">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-xs border border-white/20 rounded text-[12px] font-medium text-gold mb-5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Origin Value Addition &bull; Republic of Ghana</span>
              </div>
              <h1 className="font-heading font-semibold text-[34px] sm:text-[46px] lg:text-[52px] leading-[1.12] mb-6">
                Processing Ghanaian Produce at Origin.
              </h1>
              <p className="text-[16px] sm:text-[18px] text-white/90 leading-relaxed">
                Historically, African agricultural commodities have been exported raw, leaving post-harvest losses high and rural communities without value addition. NYULI Foods was established to reverse this trend through industrial-grade origin processing.
              </p>
            </div>
          </div>
        </section>

        {/* Mission & Vision */}
        <section className="py-20 lg:py-24 bg-white border-b border-hairline">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
            {/* Landscape Agrarian Banner */}
            <div className="mb-14 aspect-[16/7] sm:aspect-[21/8] rounded border border-hairline overflow-hidden relative group bg-[#EAECE6] shadow-xs">
              <img
                src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1800&q=85"
                alt="Expansive agricultural landscape in Ghana"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-102"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end p-6 sm:p-8">
                <span className="bg-white/90 backdrop-blur-xs text-forest text-[12px] font-semibold px-3 py-1 rounded">
                  Bono East &amp; Afram Plains &bull; Agricultural Corridors of Ghana
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
              <div className="lg:col-span-5 space-y-4 reveal-left">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-forest">
                  Our Mission &amp; Vision
                </p>
                <h2 className="font-heading font-semibold text-[30px] sm:text-[36px] text-ink leading-tight">
                  Connecting Local Agricultural Value With Global Commercial Demand.
                </h2>
                <p className="text-[15px] text-ink-muted leading-relaxed">
                  We believe Ghanaian agricultural produce should compete internationally not merely as unprocessed raw materials, but as standardized, high-grade food products tailored to commercial kitchens and wholesale distributors worldwide.
                </p>
              </div>

              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6 reveal-right">
                <div className="bg-offwhite border-t-2 border-forest p-6 sm:p-7 hover-lift">
                  <p className="text-[12px] font-semibold uppercase tracking-wider text-forest mb-2">
                    Mission
                  </p>
                  <h3 className="font-heading font-semibold text-[20px] text-ink mb-3">
                    Sustainable Processing
                  </h3>
                  <p className="text-[14px] text-ink-muted leading-relaxed">
                    To deliver premium Ghanaian agricultural produce to international food markets through responsible smallholder sourcing, rigorous processing, and dependable cold-chain supply.
                  </p>
                </div>

                <div className="bg-offwhite border-t-2 border-gold p-6 sm:p-7 hover-lift">
                  <p className="text-[12px] font-semibold uppercase tracking-wider text-forest mb-2">
                    Vision
                  </p>
                  <h3 className="font-heading font-semibold text-[20px] text-ink mb-3">
                    A Trusted African Brand
                  </h3>
                  <p className="text-[14px] text-ink-muted leading-relaxed">
                    To establish NYULI Foods as the foremost agricultural export brand connecting West African farming belts to institutional buyers across Europe, North America, and the Middle East.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Origin Processing Model */}
        <section className="py-20 lg:py-24 bg-offwhite border-b border-hairline">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="max-w-[640px] mb-14 reveal">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-forest mb-2">
                Operational Framework
              </p>
              <h2 className="font-heading font-semibold text-[30px] sm:text-[36px] text-ink leading-tight">
                Our Four-Stage Farm-to-Port Supply Chain
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white border border-hairline rounded overflow-hidden hover-lift reveal delay-100 flex flex-col">
                <div className="aspect-[16/10] bg-[#EAECE6] overflow-hidden relative">
                  <img
                    src="https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=600&q=85"
                    alt="Direct farm sourcing with Ghanaian smallholder growers"
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <span className="absolute top-2.5 left-2.5 bg-forest text-white text-[10.5px] font-semibold px-2 py-0.5 rounded">
                    01
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-heading font-semibold text-[17px] text-ink mb-1.5">
                      Direct Farm Sourcing
                    </h3>
                    <p className="text-[13px] text-ink-muted leading-relaxed">
                      Partnering directly with smallholder farmers in Atebubu, Techiman, and Afram Plains with guaranteed purchasing agreements.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-hairline rounded overflow-hidden hover-lift reveal delay-200 flex flex-col">
                <div className="aspect-[16/10] bg-[#EAECE6] overflow-hidden relative">
                  <img
                    src="https://images.unsplash.com/photo-1605000797499-95a51c5269ae?auto=format&fit=crop&w=600&q=85"
                    alt="Origin value processing and harvest cutting"
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <span className="absolute top-2.5 left-2.5 bg-forest text-white text-[10.5px] font-semibold px-2 py-0.5 rounded">
                    02
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-heading font-semibold text-[17px] text-ink mb-1.5">
                      Origin Value Processing
                    </h3>
                    <p className="text-[13px] text-ink-muted leading-relaxed">
                      Industrial peeling, hygienic sanitization, precision cutting (wedges, cubes, chips), and blast blanching within 48 hours of harvest.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-hairline rounded overflow-hidden hover-lift reveal delay-300 flex flex-col">
                <div className="aspect-[16/10] bg-[#EAECE6] overflow-hidden relative">
                  <img
                    src="https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=600&q=85"
                    alt="IQF deep freezing tunnel at -18C"
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <span className="absolute top-2.5 left-2.5 bg-forest text-white text-[10.5px] font-semibold px-2 py-0.5 rounded">
                    03
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-heading font-semibold text-[17px] text-ink mb-1.5">
                      IQF Deep Freeze (-18°C)
                    </h3>
                    <p className="text-[13px] text-ink-muted leading-relaxed">
                      Individual Quick Freezing locks in moisture, texture, and nutritional value without chemical preservatives or artificial additives.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-hairline rounded overflow-hidden hover-lift reveal delay-400 flex flex-col">
                <div className="aspect-[16/10] bg-[#EAECE6] overflow-hidden relative">
                  <img
                    src="https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=600&q=85"
                    alt="Export reefer freight loading at Port of Tema"
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <span className="absolute top-2.5 left-2.5 bg-forest text-white text-[10.5px] font-semibold px-2 py-0.5 rounded">
                    04
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-heading font-semibold text-[17px] text-ink mb-1.5">
                      Export Reefer Freight
                    </h3>
                    <p className="text-[13px] text-ink-muted leading-relaxed">
                      Coordinated loading into 40ft High Cube reefer containers at Port of Tema under strict PPRSD phytosanitary inspection.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Proven Impact Metrics */}
        <section className="py-20 lg:py-24 bg-white border-b border-hairline">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
              <div className="p-6 bg-offwhite border border-hairline rounded hover-lift">
                <p className="font-heading font-bold text-[36px] text-forest tabular-nums">-35%</p>
                <p className="text-[13px] font-medium text-ink mt-1">Post-Harvest Loss Reduction</p>
                <p className="text-[12px] text-ink-muted mt-1">Immediate processing preserves crops that would otherwise spoil</p>
              </div>
              <div className="p-6 bg-offwhite border border-hairline rounded hover-lift">
                <p className="font-heading font-bold text-[36px] text-forest tabular-nums">100%</p>
                <p className="text-[13px] font-medium text-ink mt-1">Direct Farmer Fair Agreements</p>
                <p className="text-[12px] text-ink-muted mt-1">Pre-negotiated transparent pricing above local market floors</p>
              </div>
              <div className="p-6 bg-offwhite border border-hairline rounded hover-lift">
                <p className="font-heading font-bold text-[36px] text-forest tabular-nums">-18°C</p>
                <p className="text-[13px] font-medium text-ink mt-1">Continuous Cold Chain</p>
                <p className="text-[12px] text-ink-muted mt-1">Unbroken temperature logging from Tema to Rotterdam</p>
              </div>
              <div className="p-6 bg-offwhite border border-hairline rounded hover-lift">
                <p className="font-heading font-bold text-[36px] text-forest tabular-nums">48 Hrs</p>
                <p className="text-[13px] font-medium text-ink mt-1">Harvest-to-Freezer Window</p>
                <p className="text-[12px] text-ink-muted mt-1">Rapid processing locks in freshness and starch integrity</p>
              </div>
            </div>
          </div>
        </section>

        {/* Call to Action */}
        <section className="relative bg-forest-dark py-22 text-white text-center overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1595855759920-86582396756a?auto=format&fit=crop&w=1600&q=85"
            alt="Ghanaian farm produce"
            className="absolute inset-0 w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-forest/85" />
          <div className="max-w-[700px] mx-auto px-5 relative z-10">
            <h2 className="font-heading font-semibold text-[28px] sm:text-[36px] mb-4">
              Explore Our Agricultural Produce Range
            </h2>
            <p className="text-[15.5px] text-white/90 mb-8">
              From fresh export-grade Pona yams to IQF frozen food service cuts, discover how NYULI Foods can supply your wholesale or retail requirements.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/products"
                className="w-full sm:w-auto inline-flex items-center justify-center bg-gold hover:bg-gold-hover text-forest-dark font-semibold text-[14px] px-7 py-3.5 rounded transition-colors"
              >
                View Produce Catalog
              </Link>
              <Link
                href="/contact"
                className="w-full sm:w-auto inline-flex items-center justify-center border border-white/60 hover:border-white text-white font-medium text-[14px] px-7 py-3.5 rounded transition-colors"
              >
                Contact Export Desk
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
