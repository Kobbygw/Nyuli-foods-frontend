'use client';

import React from 'react';
import Link from 'next/link';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { Leaf, Users, TrendingDown, HeartHandshake, ArrowRight, CheckCircle2 } from 'lucide-react';
import { usePlatformStore } from '@/lib/store';
import { DEFAULT_SUSTAINABILITY } from '@/lib/default-content';

export default function SustainabilityPage() {
  const siteContent = usePlatformStore((s) => s.siteContent);
  const sustainability = siteContent.sustainability?.content_data || DEFAULT_SUSTAINABILITY;
  const initiatives =
    sustainability.initiatives && sustainability.initiatives.length > 0
      ? sustainability.initiatives
      : DEFAULT_SUSTAINABILITY.initiatives;
  return (
    <div className="min-h-screen bg-white text-ink flex flex-col w-full max-w-full overflow-x-clip">
      <PublicHeader />

      <main className="flex-1 w-full max-w-full overflow-x-clip">
        {/* Page Hero */}
        <section className="relative min-h-[500px] lg:min-h-[560px] flex items-center bg-forest-dark text-white overflow-hidden pt-28 pb-16 sm:py-20 lg:py-26">
          <img
            src="https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=1800&q=85"
            alt="Ghanaian agricultural fields and farming communities"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#06180F]/95 via-[#06180F]/80 to-[#06180F]/45" />

          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10 relative z-10 w-full">
            <div className="max-w-[740px]">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-xs border border-white/20 rounded text-[12px] font-medium text-gold mb-5">
                <Leaf className="w-3.5 h-3.5" />
                <span>Agricultural Sustainability &bull; Sourcing at Origin</span>
              </div>
              <h1 className="font-heading font-semibold text-[34px] sm:text-[46px] lg:text-[50px] leading-[1.12] mb-6">
                {sustainability.headline || 'Rooted in Agriculture. Committed to Our Farming Communities.'}
              </h1>
              <p className="text-[16px] sm:text-[18px] text-white/90 leading-relaxed">
                {sustainability.description}
              </p>
            </div>
          </div>
        </section>

        {/* Responsible Sourcing Narrative */}
        <section className="py-20 lg:py-24 bg-white border-b border-hairline">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center mb-16">
              <div className="lg:col-span-6 space-y-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-forest">
                  Origin Partnerships
                </p>
                <h2 className="font-heading font-semibold text-[30px] sm:text-[36px] text-ink leading-tight">
                  Where Our Produce Begins: Direct Farmer Engagement.
                </h2>
                <p className="text-[15px] text-ink-muted leading-relaxed">
                  Quality food export starts long before industrial processing. NYULI Foods maintains direct, long-term working relationships with Ghanaian smallholder growers across the Bono East, Ashanti, and Eastern agricultural corridors.
                </p>
                <p className="text-[15px] text-ink-muted leading-relaxed">
                  By eliminating speculative middlemen and purchasing directly at harvest, we provide smallholders with stable off-take contracts while giving international buyers transparent traceability into farm origin.
                </p>

                <div className="pt-2">
                  <div className="p-4 bg-offwhite border-l-3 border-forest rounded-r">
                    <p className="text-[13.5px] text-ink font-medium">
                      &ldquo;Fair off-take agreements ensure growers invest in sustainable agronomy, high-grade seed yams, and soil health for generations to come.&rdquo;
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 reveal-right">
                <div className="aspect-[16/10] overflow-hidden rounded border border-hairline relative group bg-[#EAECE6] shadow-xs">
                  <img
                    src="https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?auto=format&fit=crop&w=1200&q=85"
                    alt="Direct relationships with agricultural farmers in Ghana"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute bottom-3 left-3 bg-forest/90 backdrop-blur-xs text-white text-[11.5px] font-medium px-3 py-1 rounded">
                    Direct Smallholder Relationship &bull; Fair Settlement
                  </div>
                </div>
              </div>
            </div>

            {/* Sourcing Commitments 3-Card Strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-hairline">
              {initiatives.map((init: any, idx: number) => (
                <div key={idx} className="bg-offwhite border border-hairline rounded p-6 hover-lift">
                  <div className="w-9 h-9 rounded bg-forest/10 flex items-center justify-center text-forest mb-3">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <h3 className="font-heading font-semibold text-[17px] text-ink mb-1.5">
                    {init.title}
                  </h3>
                  <p className="text-[13px] text-ink-muted leading-relaxed">
                    {init.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Post-Harvest Loss Reduction */}
        <section className="py-20 lg:py-24 bg-offwhite border-b border-hairline">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="max-w-[680px] mb-14">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-forest mb-2">
                Food Loss Mitigation
              </p>
              <h2 className="font-heading font-semibold text-[30px] sm:text-[36px] text-ink leading-tight">
                Tackling West Africa&apos;s 35% Post-Harvest Yam Deficit
              </h2>
              <p className="text-[15px] text-ink-muted mt-3 leading-relaxed">
                Traditional raw yam export suffers from excessive transit decay, fungal rotting, and mechanical damage during weeks of humid tropical transit.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-white border border-hairline rounded overflow-hidden hover-lift flex flex-col">
                <div className="aspect-[16/10] bg-[#EAECE6] overflow-hidden relative">
                  <img
                    src="https://images.unsplash.com/photo-1605000797499-95a51c5269ae?auto=format&fit=crop&w=600&q=85"
                    alt="Immediate farm-gate harvest intake"
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <span className="absolute top-2.5 left-2.5 bg-forest text-white text-[10.5px] font-semibold px-2 py-0.5 rounded">
                    01
                  </span>
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-heading font-semibold text-[18px] text-ink mb-2">
                      Immediate 48h Processing
                    </h3>
                    <p className="text-[13.5px] text-ink-muted leading-relaxed">
                      Crops are moved from farm-gate to our washing and blast-freezing plant within 48 hours of digging, arresting enzymatic decomposition at its root.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-hairline rounded overflow-hidden hover-lift flex flex-col">
                <div className="aspect-[16/10] bg-[#EAECE6] overflow-hidden relative">
                  <img
                    src="https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=600&q=85"
                    alt="Agricultural soil conservation and circular organic amendments"
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <span className="absolute top-2.5 left-2.5 bg-forest text-white text-[10.5px] font-semibold px-2 py-0.5 rounded">
                    02
                  </span>
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-heading font-semibold text-[18px] text-ink mb-2">
                      Zero Peeling Waste Loop
                    </h3>
                    <p className="text-[13.5px] text-ink-muted leading-relaxed">
                      Peeling and trimming byproducts are routed into local livestock feeds and organic soil compost amendments, establishing circular nutrient recycling.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-hairline rounded overflow-hidden hover-lift flex flex-col">
                <div className="aspect-[16/10] bg-[#EAECE6] overflow-hidden relative">
                  <img
                    src="https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=600&q=85"
                    alt="Long shelf-life stability with blast freezing"
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <span className="absolute top-2.5 left-2.5 bg-forest text-white text-[10.5px] font-semibold px-2 py-0.5 rounded">
                    03
                  </span>
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-heading font-semibold text-[18px] text-ink mb-2">
                      18-Month Shelf Stability
                    </h3>
                    <p className="text-[13.5px] text-ink-muted leading-relaxed">
                      IQF blast freezing provides an 18-month commercial shelf life at -18°C, shielding international importers from perishable transit write-offs.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Why Shared Value Matters */}
        <section className="py-20 lg:py-24 bg-white border-b border-hairline">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="border-l-4 border-gold pl-6 sm:pl-8 max-w-[800px] mb-12">
              <h3 className="font-heading font-semibold text-[24px] sm:text-[28px] text-ink mb-2">
                Our Community Reinvestment Pledge
              </h3>
              <p className="text-[15px] text-ink-muted leading-relaxed">
                As NYULI Foods scales export consignments through Port of Tema, a designated proportion of processing operating profits is reinvested directly into rural community infrastructure: solar-powered boreholes, clean crop aggregation sheds, and farm-to-road culverts.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
              <div className="p-5 border border-hairline rounded bg-offwhite">
                <p className="font-semibold text-ink text-[15px] mb-1">Traceability at the Source</p>
                <p className="text-[13px] text-ink-muted">Clear visibility for international buyers into the specific cooperative and district where produce was cultivated.</p>
              </div>
              <div className="p-5 border border-hairline rounded bg-offwhite">
                <p className="font-semibold text-ink text-[15px] mb-1">Local Industrial Employment</p>
                <p className="text-[13px] text-ink-muted">Creating skilled manufacturing, machine operation, and food safety quality assurance jobs within Ghana.</p>
              </div>
              <div className="p-5 border border-hairline rounded bg-offwhite">
                <p className="font-semibold text-ink text-[15px] mb-1">Long-Term Supply Resilience</p>
                <p className="text-[13px] text-ink-muted">Healthy, supported farming communities guarantee predictable seasonal yields and commercial reliability.</p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Banner */}
        <section className="relative bg-forest-dark py-22 text-white text-center overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?auto=format&fit=crop&w=1600&q=85"
            alt="Agricultural farming community in Ghana"
            className="absolute inset-0 w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-forest/85" />
          <div className="max-w-[650px] mx-auto px-5 relative z-10">
            <h2 className="font-heading font-semibold text-[28px] sm:text-[34px] mb-4">
              Partner with a Purpose-Driven Ghanaian Exporter
            </h2>
            <p className="text-[15px] text-white/90 mb-8">
              Discuss how your institutional supply contract can support sustainable African agriculture while delivering dependable food service commodities.
            </p>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 bg-gold hover:bg-gold-hover text-forest-dark font-semibold text-[14px] px-7 py-3.5 rounded transition-colors"
            >
              <span>Contact Our Sourcing &amp; Trade Desk</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
