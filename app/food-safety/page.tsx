'use client';

import React from 'react';
import Link from 'next/link';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { ShieldCheck, CheckCircle2, FileText, ArrowRight, Thermometer, AlertCircle } from 'lucide-react';
import { usePlatformStore } from '@/lib/store';
import { DEFAULT_CERTIFICATIONS } from '@/lib/default-content';
import { CertificationItem } from '@/types';

export default function FoodSafetyPage() {
  const siteContent = usePlatformStore((s) => s.siteContent);
  const certificationsData =
    siteContent.certifications?.content_data?.certifications || DEFAULT_CERTIFICATIONS;
  const complianceRegister: CertificationItem[] = (certificationsData as CertificationItem[]).filter(
    (c: any) => c.isPublished !== false
  );

  return (
    <div className="min-h-screen bg-white text-ink flex flex-col w-full max-w-full overflow-x-clip">
      <PublicHeader />

      <main className="flex-1 w-full max-w-full overflow-x-clip">
        {/* Page Hero */}
        <section className="relative min-h-[500px] lg:min-h-[560px] flex items-center bg-forest-dark text-white overflow-hidden pt-28 pb-16 sm:py-20 lg:py-26">
          <img
            src="https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=1800&q=85"
            alt="Clean food processing and hygienic preparation facility"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#06180F]/95 via-[#06180F]/80 to-[#06180F]/45" />

          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10 relative z-10 w-full">
            <div className="max-w-[740px]">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-xs border border-white/20 rounded text-[12px] font-medium text-gold mb-5">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Food Safety &amp; Compliance Standards</span>
              </div>
              <h1 className="font-heading font-semibold text-[34px] sm:text-[46px] lg:text-[50px] leading-[1.12] mb-6">
                Quality and Safety at Every Stage of Origin.
              </h1>
              <p className="text-[16px] sm:text-[18px] text-white/90 leading-relaxed">
                From raw root harvest to deep blast-freezing and reefer sealing at Port of Tema, we adhere to strict process controls and complete regulatory transparency.
              </p>
            </div>
          </div>
        </section>

        {/* 4-Stage Quality Framework */}
        <section className="py-20 lg:py-24 bg-white border-b border-hairline">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="max-w-[640px] mb-14">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-forest mb-2">
                Process Controls
              </p>
              <h2 className="font-heading font-semibold text-[30px] sm:text-[36px] text-ink leading-tight">
                Our Four Critical Control Stages
              </h2>
              <p className="text-[15px] text-ink-muted mt-2">
                Standardized verification checklists at every transition point in our Ghanaian processing chain.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white border border-hairline rounded overflow-hidden hover-lift flex flex-col">
                <div className="aspect-[16/10] bg-[#EAECE6] overflow-hidden relative">
                  <img
                    src="https://images.unsplash.com/photo-1605000797499-95a51c5269ae?auto=format&fit=crop&w=600&q=85"
                    alt="Raw agricultural material intake and tuber grading"
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <span className="absolute top-2.5 left-2.5 bg-forest text-white text-[10.5px] font-semibold px-2 py-0.5 rounded">
                    Stage 01
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-heading font-semibold text-[17px] text-ink mb-1.5">
                      Raw Material Intake
                    </h3>
                    <p className="text-[13px] text-ink-muted leading-relaxed">
                      Incoming yams undergo visual grading, size calibration, moisture checks, and immediate sorting to reject tubers with pest marks or mechanical bruises.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-hairline rounded overflow-hidden hover-lift flex flex-col">
                <div className="aspect-[16/10] bg-[#EAECE6] overflow-hidden relative">
                  <img
                    src="https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=600&q=85"
                    alt="Sanitized mechanical cutting and steam blanching"
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <span className="absolute top-2.5 left-2.5 bg-forest text-white text-[10.5px] font-semibold px-2 py-0.5 rounded">
                    Stage 02
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-heading font-semibold text-[17px] text-ink mb-1.5">
                      Hygienic Cutting
                    </h3>
                    <p className="text-[13px] text-ink-muted leading-relaxed">
                      Sanitized mechanical peeling, potable water wash baths, uniform laser/mechanical slicing, and calibrated steam blanching to inactivate polyphenol oxidase.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-hairline rounded overflow-hidden hover-lift flex flex-col">
                <div className="aspect-[16/10] bg-[#EAECE6] overflow-hidden relative">
                  <img
                    src="https://images.unsplash.com/photo-1584992236310-6edddc08acff?auto=format&fit=crop&w=600&q=85"
                    alt="IQF blast freezing tunnel and temperature monitoring"
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <span className="absolute top-2.5 left-2.5 bg-forest text-white text-[10.5px] font-semibold px-2 py-0.5 rounded">
                    Stage 03
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-heading font-semibold text-[17px] text-ink mb-1.5">
                      IQF Blast Freezing
                    </h3>
                    <p className="text-[13px] text-ink-muted leading-relaxed">
                      Rapid core temperature drop to -30°C in an IQF tunnel, followed by automated weighing into food-grade poly bags inside reinforced 5-ply export master cartons.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-hairline rounded overflow-hidden hover-lift flex flex-col">
                <div className="aspect-[16/10] bg-[#EAECE6] overflow-hidden relative">
                  <img
                    src="https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=600&q=85"
                    alt="PPRSD phytosanitary clearance and maritime container sealing"
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <span className="absolute top-2.5 left-2.5 bg-forest text-white text-[10.5px] font-semibold px-2 py-0.5 rounded">
                    Stage 04
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-heading font-semibold text-[17px] text-ink mb-1.5">
                      Phytosanitary Clearance
                    </h3>
                    <p className="text-[13px] text-ink-muted leading-relaxed">
                      Official physical container inspection by Ghana&apos;s PPRSD officers at Port of Tema, seal verification, and issuance of Phytosanitary Certificates.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Regulatory Transparency Register */}
        <section className="py-20 lg:py-24 bg-offwhite border-b border-hairline">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
              <div className="lg:col-span-5 space-y-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-forest">
                  Regulatory Integrity
                </p>
                <h2 className="font-heading font-semibold text-[30px] sm:text-[36px] text-ink leading-tight">
                  Transparent Status Register (No Unearned Badges)
                </h2>
                <p className="text-[15px] text-ink-muted leading-relaxed">
                  We believe international buyers deserve direct, honest clarity regarding regulatory accreditations. We do not display promotional seals or unverified claims.
                </p>
                <div className="bg-white border-l-4 border-forest p-5 rounded-r">
                  <p className="text-[13.5px] text-ink leading-relaxed font-medium">
                    Consignment documentation (PPRSD Phytosanitary, Certificate of Origin, Bill of Lading, Non-GMO declarations) is uploaded per shipment to the verified Buyer Portal document vault.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7 bg-white border border-hairline rounded divide-y divide-hairline">
                {complianceRegister.map((item: CertificationItem) => (
                  <div key={item.authority} className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="font-heading font-semibold text-[16px] text-ink">
                        {item.authority}
                      </h3>
                      <p className="text-[13px] text-ink-subtle mt-0.5">{item.fullName}</p>
                      <p className="text-[12px] text-ink-muted mt-1">{item.scope}</p>
                    </div>
                    <span
                      className={`inline-flex items-center self-start sm:self-center text-[11.5px] font-bold tracking-wider uppercase px-3 py-1 rounded ${
                        item.statusType === 'active'
                          ? 'bg-sage text-forest border border-forest/20'
                          : item.statusType === 'in-progress'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-offwhite text-ink-subtle border border-hairline'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Cold-Chain Continuity Section */}
        <section className="py-20 lg:py-24 bg-white border-b border-hairline">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 space-y-4">
                <div className="w-10 h-10 rounded-full bg-forest/10 text-forest flex items-center justify-center">
                  <Thermometer className="w-5 h-5" />
                </div>
                <h2 className="font-heading font-semibold text-[28px] sm:text-[34px] text-ink leading-tight">
                  Unbroken Reefer Cold Chain from Tema to Port of Discharge
                </h2>
                <p className="text-[15px] text-ink-muted leading-relaxed">
                  Frozen consignments are loaded directly into pre-cooled Maersk, CMA CGM, or MSC 40ft High Cube reefer units at our facility. Dual digital temperature data-loggers accompany every container to record temperature curves throughout ocean transit.
                </p>
                <div className="flex items-center gap-6 pt-2">
                  <div>
                    <span className="font-heading font-bold text-[24px] text-forest">-18°C</span>
                    <p className="text-[12px] text-ink-muted">Set-point ocean transit</p>
                  </div>
                  <div className="h-8 w-px bg-hairline" />
                  <div>
                    <span className="font-heading font-bold text-[24px] text-forest">100%</span>
                    <p className="text-[12px] text-ink-muted">Datalogger retrieval</p>
                  </div>
                  <div className="h-8 w-px bg-hairline" />
                  <div>
                    <span className="font-heading font-bold text-[24px] text-forest">Tema</span>
                    <p className="text-[12px] text-ink-muted">Direct coastal gateway</p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 bg-offwhite border border-hairline rounded p-8">
                <h3 className="font-heading font-semibold text-[18px] text-ink mb-3">
                  Document Dispatch Checklist per Consignment
                </h3>
                <ul className="space-y-2.5 text-[13.5px] text-ink-muted">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-forest shrink-0" />
                    <span>Commercial Invoice &amp; Detailed Packing List</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-forest shrink-0" />
                    <span>Clean On-Board Ocean Bill of Lading</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-forest shrink-0" />
                    <span>Official PPRSD Phytosanitary Certificate</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-forest shrink-0" />
                    <span>Certificate of Origin (Ghana National Chamber of Commerce)</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-forest shrink-0" />
                    <span>Reefer Datalogger Cold-Chain Calibration Log</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Banner */}
        <section className="relative bg-forest-dark py-22 text-white text-center overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1578575437130-527eed3abbec?auto=format&fit=crop&w=1600&q=85"
            alt="International maritime shipping and cold chain freight"
            className="absolute inset-0 w-full h-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-forest/85" />
          <div className="max-w-[650px] mx-auto px-5 relative z-10">
            <h2 className="font-heading font-semibold text-[28px] sm:text-[34px] mb-4">
              Have Specific Food Safety or Audit Questions?
            </h2>
            <p className="text-[15px] text-white/90 mb-8">
              Connect directly with our quality assurance team to request technical produce data sheets or discuss third-party pre-shipment inspections.
            </p>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 bg-gold hover:bg-gold-hover text-forest-dark font-semibold text-[14px] px-7 py-3.5 rounded transition-colors"
            >
              <span>Contact Quality Assurance Desk</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
