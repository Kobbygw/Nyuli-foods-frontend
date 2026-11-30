'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { api } from '@/lib/api';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/ui/Toast';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { ProduceDetailModal } from '@/components/public/ProduceDetailModal';
import { Modal } from '@/components/ui/Modal';
import { Product } from '@/types';
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  Leaf,
  Layers,
  CheckCircle2,
  Phone,
  Mail,
  MapPin,
  Clock,
  Thermometer,
  FileText,
  Anchor,
  Sparkles,
  Send,
  Loader2,
  Package,
  Calendar,
} from 'lucide-react';
import { INCOTERMS } from '@/lib/constants';
import { DEFAULT_PRODUCT_IMAGE } from '@/lib/transformers';
import {
  DEFAULT_HERO_CONTENT,
  DEFAULT_OPERATIONAL_PILLARS,
  DEFAULT_SEASONAL_CROPS,
  DEFAULT_INFRASTRUCTURE,
  DEFAULT_SUSTAINABILITY,
  DEFAULT_CERTIFICATIONS,
  DEFAULT_CONTACT_INFO,
} from '@/lib/default-content';

const HERO_IMAGES = [
  'https://images.unsplash.com/photo-1630384060421-cb20d0e0649d?auto=format&fit=crop&w=2000&q=85',
  'https://images.unsplash.com/photo-1632667356651-eb7ad6f8ecfb?w=1920&auto=format&fit=crop&q=85',
  'https://media.istockphoto.com/id/2237288071/photo/african-agriculture-entrepreneur-woman-farmer-harvests-ripe-tomatoes-in-her-field-with-a-smile.webp?a=1&b=1&s=612x612&w=0&k=20&c=jXqLEA_lgHKk11m458f6TllSZyNi2OYkxiAM-q9zxb0=',
  'https://media.istockphoto.com/id/1081492708/photo/full-length-of-farmer-watering-on-land.webp?a=1&b=1&s=612x612&w=0&k=20&c=nPJ7Isvq9Iik46rzS5OEiHp6pgx-fyXJh1qxoHNO-Ng=',
  'https://media.istockphoto.com/id/2203465458/photo/eco-friendly-market-sustainable-shopping-customer-receives-a-bag-of-fresh-produce-from.webp?a=1&b=1&s=612x612&w=0&k=20&c=zsjU8_y7n8zKXgORGcoi3_RiyaVhELOFs5Y8aMQtoSI=',
];

export default function HomePage() {
  const router = useRouter();
  const { products, siteContent, syncFromBackend } = usePlatformStore();
  const { showToast } = useToast();

  const [activeHeroImg, setActiveHeroImg] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveHeroImg((prev) => (prev + 1) % HERO_IMAGES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  const hero = siteContent.hero?.content_data || DEFAULT_HERO_CONTENT;
  const pillars: any[] = siteContent.pillars?.content_data?.items || DEFAULT_OPERATIONAL_PILLARS;
  const seasonalCalendar = siteContent.seasonal_calendar?.content_data || {};
  const activeSeasonalCrops = (
    seasonalCalendar.crops || DEFAULT_SEASONAL_CROPS
  ).filter((c: any) => c.isActive !== false);
  const infrastructure = siteContent.infrastructure?.content_data || DEFAULT_INFRASTRUCTURE;
  const sustainability = siteContent.sustainability?.content_data || DEFAULT_SUSTAINABILITY;
  const certifications = (
    siteContent.certifications?.content_data?.certifications || DEFAULT_CERTIFICATIONS
  ).filter((c: any) => c.isPublished !== false);
  const contactInfo = siteContent.contact_info?.content_data || DEFAULT_CONTACT_INFO;

  const [loadingProducts, setLoadingProducts] = useState(true);
  const [inquiryProduct, setInquiryProduct] = useState('');
  const [inquiryName, setInquiryName] = useState('');
  const [inquiryEmail, setInquiryEmail] = useState('');
  const [inquiryCompany, setInquiryCompany] = useState('');
  const [inquiryCountry, setInquiryCountry] = useState('');
  const [inquiryQty, setInquiryQty] = useState('500');
  const [inquiryUnit, setInquiryUnit] = useState('Cartons (10kg)');
  const [inquiryIncoterm, setInquiryIncoterm] = useState<string>(INCOTERMS[0]);
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [inquirySuccess, setInquirySuccess] = useState(false);
  const [submittingInquiry, setSubmittingInquiry] = useState(false);
  const [selectedProduce, setSelectedProduce] = useState<Product | null>(null);

  // Quote Request Modal State (when triggered from ProduceDetailModal)
  const [quoteModalProduct, setQuoteModalProduct] = useState<string | null>(null);
  const [quoteName, setQuoteName] = useState('');
  const [quoteEmail, setQuoteEmail] = useState('');
  const [quoteCompany, setQuoteCompany] = useState('');
  const [quoteQty, setQuoteQty] = useState('500');
  const [quoteIncoterm, setQuoteIncoterm] = useState<string>(INCOTERMS[0]);
  const [quoteNotes, setQuoteNotes] = useState('');
  const [submittingQuote, setSubmittingQuote] = useState(false);

  useEffect(() => {
    let isMounted = true;
    syncFromBackend()
      .catch((err) => console.warn('Could not sync products from backend:', err))
      .finally(() => {
        if (isMounted) setLoadingProducts(false);
      });
    return () => {
      isMounted = false;
    };
  }, [syncFromBackend]);

  const publicProducts = products.filter((p) => p.publishedPublic);
  const featuredProducts = publicProducts.slice(0, 4);

  // Initialize selected inquiry product once real catalog items load
  useEffect(() => {
    if (!inquiryProduct && publicProducts.length > 0) {
      setInquiryProduct(publicProducts[0].name);
    }
  }, [publicProducts, inquiryProduct]);

  const handleInquireProduct = (productName: string) => {
    setSelectedProduce(null);
    setQuoteModalProduct(productName);
  };

  const handleSubmitQuoteModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteModalProduct) return;
    setSubmittingQuote(true);
    try {
      await api.inquiries.create({
        name: quoteName.trim(),
        email: quoteEmail.trim(),
        company: quoteCompany.trim(),
        country: 'Export Destination',
        product: quoteModalProduct,
        quantity: quoteQty.trim() || '500',
        unit: 'Cartons (10kg)',
        incoterm: quoteIncoterm,
        message: quoteNotes.trim(),
      });
      showToast(
        `Quotation request for ${quoteQty} Cartons of ${quoteModalProduct} submitted. Our trade desk will contact ${quoteEmail} within 24 hours.`
      );
      setQuoteModalProduct(null);
      setQuoteName('');
      setQuoteEmail('');
      setQuoteCompany('');
      setQuoteNotes('');
    } catch (err: any) {
      console.error('Quote modal error:', err);
      showToast(err.message || 'Unable to submit quotation request.', 'error');
    } finally {
      setSubmittingQuote(false);
    }
  };

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingInquiry(true);
    try {
      await api.inquiries.create({
        name: inquiryName.trim(),
        email: inquiryEmail.trim(),
        company: inquiryCompany.trim(),
        country: inquiryCountry.trim(),
        product: inquiryProduct || (publicProducts[0]?.name ?? 'Custom Agricultural Specification'),
        quantity: inquiryQty.trim() || '500',
        unit: inquiryUnit,
        incoterm: inquiryIncoterm,
        message: inquiryMessage.trim(),
      });
      setInquirySuccess(true);
      showToast('Your export inquiry has been received. Our trade desk will respond within 24 hours.');
    } catch (err: any) {
      console.error('Inquiry submission error:', err);
      showToast(err.message || 'Unable to submit export inquiry. Please try again.', 'error');
    } finally {
      setSubmittingInquiry(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-ink selection:bg-forest selection:text-white flex flex-col w-full max-w-full overflow-x-clip">
      <PublicHeader />

      <main className="flex-1 w-full max-w-full overflow-x-clip">
        {/* A. Hero Section */}
        <section className="relative min-h-[560px] lg:min-h-[620px] flex items-center bg-forest-dark text-white overflow-hidden pt-28 pb-16 sm:py-20 lg:py-26">
          {/* Fading Background Photos Slideshow */}
          {HERO_IMAGES.map((imgSrc, idx) => (
            <div
              key={imgSrc}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                idx === activeHeroImg ? 'opacity-100 scale-100' : 'opacity-0 scale-102 pointer-events-none'
              }`}
              style={{ transitionProperty: 'opacity, transform', transitionDuration: '1200ms' }}
            >
              <img
                src={imgSrc}
                alt="Agricultural produce and Ghanaian farming operations"
                className="w-full h-full object-cover object-center"
                loading={idx === 0 ? 'eager' : 'lazy'}
              />
            </div>
          ))}

          {/* Vignette & Contrast Overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#06180F]/95 via-[#06180F]/80 to-[#06180F]/45" />

          {/* Slideshow Progress Dots */}
          <div className="absolute bottom-6 right-6 sm:bottom-8 sm:right-10 z-20 flex items-center gap-2">
            {HERO_IMAGES.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveHeroImg(idx)}
                aria-label={`View background image ${idx + 1}`}
                className={`h-1.5 transition-all duration-300 rounded-full cursor-pointer ${
                  idx === activeHeroImg
                    ? 'w-6 bg-gold'
                    : 'w-2 bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>

          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10 relative z-10 w-full">
            <div className="max-w-[720px] animate-fade-in-up">
              <h1 className="font-heading font-semibold text-[28px] xs:text-[34px] sm:text-[46px] lg:text-[54px] leading-[1.14] tracking-tight mb-5 text-balance">
                {hero.headline}
              </h1>
              <p className="text-[14.5px] sm:text-[17.5px] text-white/90 leading-relaxed max-w-[600px] mb-8">
                {hero.description}
              </p>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                <Link
                  href={hero.primaryCtaLink || '/portal/catalog'}
                  className="bg-gold hover:bg-gold-hover text-forest-dark font-semibold text-[14.5px] px-7 py-3.5 rounded transition-colors text-center shadow-sm"
                >
                  {hero.primaryCtaText || 'Order for Delivery in Ghana'}
                </Link>
                <a
                  href={hero.secondaryCtaLink || '#export-inquiry'}
                  className="border border-white/70 hover:border-white hover:bg-white/10 text-white font-medium text-[14.5px] px-7 py-3.5 rounded transition-colors text-center backdrop-blur-xs"
                >
                  {hero.secondaryCtaText || 'Request International Export'}
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* B. Core Pillars Strip */}
        <section className="bg-white border-b border-hairline py-8">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5 sm:gap-6 lg:gap-8">
              {pillars.slice(0, 4).map((p: any, i: number) => {
                const icons = [Layers, Truck, Leaf, ShieldCheck];
                const IconComponent = icons[i % icons.length];
                return (
                  <div
                    key={p.id || i}
                    className="flex items-start gap-3.5 p-2 rounded hover-lift reveal"
                    style={{ animationDelay: `${(i + 1) * 100}ms` }}
                  >
                    <div className="w-10 h-10 rounded bg-offwhite border border-hairline flex items-center justify-center text-forest shrink-0">
                      <IconComponent className="w-5 h-5 stroke-[1.8]" />
                    </div>
                    <div>
                      <h2 className="font-heading font-semibold text-[14.5px] text-ink">
                        {p.title}
                      </h2>
                      <p className="text-[12.5px] text-ink-muted mt-0.5 leading-snug">
                        {p.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Agrarian Origin Showcase */}
        <section className="py-16 lg:py-20 bg-offwhite border-b border-hairline">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 reveal">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-forest mb-2">
                  Agrarian Heritage &bull; Republic of Ghana
                </p>
                <h2 className="font-heading font-semibold text-[28px] sm:text-[34px] text-ink leading-tight">
                  Where Our Produce Begins: The Farming Belts
                </h2>
                <p className="text-[14.5px] text-ink-muted mt-2 max-w-[620px]">
                  Partnering directly with smallholder growers across Techiman, Atebubu, and the Afram Plains to secure peak-harvest quality, fair-trade compensation, and total supply traceability.
                </p>
              </div>
              <Link
                href="/about"
                className="mt-4 md:mt-0 inline-flex items-center gap-1.5 text-forest font-semibold text-[13.5px] hover:underline shrink-0"
              >
                <span>Discover our smallholder model</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* 3-Photo Editorial Agrarian Strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
              <div className="group bg-white border border-hairline rounded overflow-hidden hover-lift reveal delay-100">
                <div className="aspect-[16/10] overflow-hidden relative bg-[#EAECE6]">
                  <img
                    src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=85"
                    alt="Expansive agricultural landscape in Ghana"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute top-3 left-3 bg-ink/75 backdrop-blur-xs text-white text-[11px] font-medium px-2.5 py-1 rounded">
                    Techiman &bull; Bono East Belt
                  </div>
                </div>
                <div className="p-5">
                  <h3 className="font-heading font-semibold text-[17px] text-ink mb-1.5">
                    Lush Tropical Farmlands
                  </h3>
                  <p className="text-[13px] text-ink-muted leading-relaxed">
                    Fertile, well-drained soils producing high-starch, dense-flesh white yams and high-yield cashew and cocoa crops.
                  </p>
                </div>
              </div>

              <div className="group bg-white border border-hairline rounded overflow-hidden hover-lift reveal delay-200">
                <div className="aspect-[16/10] overflow-hidden relative bg-[#EAECE6]">
                  <img
                    src="https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=1200&q=85"
                    alt="Ghanaian farmers cultivating and harvesting produce"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute top-3 left-3 bg-forest text-white text-[11px] font-medium px-2.5 py-1 rounded">
                    Direct Farmer Off-Take
                  </div>
                </div>
                <div className="p-5">
                  <h3 className="font-heading font-semibold text-[17px] text-ink mb-1.5">
                    Smallholder Partnerships
                  </h3>
                  <p className="text-[13px] text-ink-muted leading-relaxed">
                    Long-term off-take agreements eliminating speculative middlemen and guaranteeing pre-harvest price floors.
                  </p>
                </div>
              </div>

              <div className="group bg-white border border-hairline rounded overflow-hidden hover-lift reveal delay-300">
                <div className="aspect-[16/10] overflow-hidden relative bg-[#EAECE6]">
                  <img
                    src="https://images.unsplash.com/photo-1605000797499-95a51c5269ae?auto=format&fit=crop&w=1200&q=85"
                    alt="Fresh agricultural harvest and crop sorting"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute top-3 left-3 bg-gold text-forest-dark text-[11px] font-semibold px-2.5 py-1 rounded">
                    48h Farm-Gate Intake
                  </div>
                </div>
                <div className="p-5">
                  <h3 className="font-heading font-semibold text-[17px] text-ink mb-1.5">
                    Field-to-Facility Speed
                  </h3>
                  <p className="text-[13px] text-ink-muted leading-relaxed">
                    Rapid transit from digging to our sanitization and blast-freezing plant halts enzymatic breakdown and spoilage.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Ghana Agrarian Crop Seasonality & Origin Intake Schedule */}
        <section className="py-16 lg:py-20 bg-white border-b border-hairline">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 reveal">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-forest bg-sage px-2.5 py-1 rounded mb-2.5">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Agrarian Supply Chain Transparency</span>
                </div>
                <h2 className="font-heading font-semibold text-[28px] sm:text-[34px] text-ink leading-tight">
                  {seasonalCalendar.headline || 'Ghana Agrarian Crop Seasonality • Origin Intake Schedule'}
                </h2>
                <p className="text-[14.5px] text-ink-muted mt-2 max-w-[660px]">
                  {seasonalCalendar.description ||
                    'Direct smallholder intake and processing timelines across Ghana\'s agrarian belts. Plan seasonal procurement, forward supply contracts, and container freight allocations.'}
                </p>
              </div>
              <div className="mt-4 md:mt-0 flex items-center gap-2 text-[12px] font-medium text-ink-secondary bg-offwhite border border-hairline px-3.5 py-2 rounded shrink-0">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Origin Aggregation Active &bull; Techiman &amp; Bono East</span>
              </div>
            </div>

            {/* Dynamic Seasonality Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {activeSeasonalCrops.map((c: any, idx: number) => (
                <div
                  key={c.id || c.crop}
                  className="bg-offwhite border border-hairline rounded p-5 flex flex-col justify-between hover-lift reveal"
                  style={{ animationDelay: `${(idx + 1) * 100}ms` }}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted truncate">
                        {c.category}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-forest bg-white px-2 py-0.5 rounded border border-hairline/80 shrink-0">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${c.indicator}`} />
                        {c.badge}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-heading font-semibold text-[17px] text-ink leading-snug">
                        {c.crop}
                      </h3>
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center gap-1.5 text-[12px] text-ink-secondary">
                          <MapPin className="w-3.5 h-3.5 text-forest shrink-0" />
                          <span className="truncate">{c.belt}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[12px] text-forest font-medium">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span>{c.window}</span>
                        </div>
                      </div>
                    </div>

                    <p className="text-[12.5px] text-ink-muted leading-relaxed">
                      {c.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-hairline/80 space-y-2.5">
                    <div className="text-[11px] text-ink-secondary bg-white px-2.5 py-1.5 rounded border border-hairline/60">
                      <span className="font-medium text-ink">Export Prep:</span> {c.specs}
                    </div>
                    <a
                      href="#export-inquiry"
                      onClick={() => {
                        setInquiryProduct(c.crop);
                      }}
                      className="w-full inline-flex items-center justify-center gap-1 text-[12px] font-semibold text-forest hover:text-forest-dark hover:underline transition-colors py-1"
                    >
                      <span>Inquire for Allocation</span>
                      <ArrowRight className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* C. Produce Showcase */}
        <section id="products" className="py-20 lg:py-24 bg-white border-b border-hairline">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 reveal">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-forest mb-2">
                  Our Products &bull; Featured Portfolio
                </p>
                <h2 className="font-heading font-semibold text-[30px] sm:text-[36px] text-ink">
                  From Ghana&apos;s Farms to Your Market.
                </h2>
                <p className="text-[15px] text-ink-muted mt-2 max-w-[580px]">
                  Explore our range of carefully prepared agricultural produce, standardized and phytosanitary-certified for international buyers and commercial food service.
                </p>
              </div>
              {publicProducts.length > 0 && (
                <Link
                  href="/products"
                  className="mt-4 md:mt-0 inline-flex items-center gap-1.5 text-forest font-semibold text-[14px] hover:underline"
                >
                  <span>View All Products in Catalog ({publicProducts.length})</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>

            {/* Produce Grid / Loading / Clean Empty State */}
            {loadingProducts ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="bg-white border border-hairline rounded overflow-hidden p-4 space-y-3 animate-pulse"
                  >
                    <div className="aspect-[16/10] bg-offwhite/80 rounded" />
                    <div className="h-4 bg-offwhite/90 rounded w-3/4" />
                    <div className="h-3 bg-offwhite/70 rounded w-full" />
                    <div className="h-3 bg-offwhite/70 rounded w-2/3" />
                    <div className="pt-3 border-t border-hairline/60 flex justify-between">
                      <div className="h-3 bg-offwhite/80 rounded w-1/3" />
                      <div className="h-3 bg-offwhite/80 rounded w-1/4" />
                    </div>
                  </div>
                ))}
              </div>
            ) : featuredProducts.length === 0 ? (
              <div className="bg-white border border-dashed border-hairline rounded p-12 text-center max-w-[680px] mx-auto my-4">
                <div className="w-12 h-12 rounded-full bg-sage/60 text-forest mx-auto flex items-center justify-center mb-3">
                  <Package className="w-6 h-6 stroke-[1.8]" />
                </div>
                <h3 className="font-heading font-semibold text-[18px] text-ink mb-1.5">
                  Export Batches Currently In Preparation
                </h3>
                <p className="text-[13.5px] text-ink-muted leading-relaxed mb-6">
                  Our processing runs and export consignments are being scheduled ex-Port of Tema. Contact our export desk to request custom commodity cuts, bulk packaging, or container allocations.
                </p>
                <a
                  href="#export-inquiry"
                  className="inline-flex items-center gap-2 bg-forest hover:bg-forest-dark text-white font-medium text-[13px] px-5 py-2.5 rounded transition-colors shadow-xs"
                >
                  <span>Request Custom Commodity Export</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {featuredProducts.map((p) => (
                  <article
                    key={p.id}
                    onClick={() => setSelectedProduce(p)}
                    className="bg-white border border-hairline rounded overflow-hidden flex flex-col group hover:border-forest/50 hover:shadow-md transition-all duration-300 cursor-pointer"
                  >
                    <div className="aspect-[16/10] bg-offwhite overflow-hidden relative">
                      {p.image ? (
                        <img
                          src={p.image}
                          alt={p.name}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-offwhite text-forest/40 p-4">
                          <Package className="w-9 h-9 mb-1" />
                          <span className="text-[11.5px] font-medium text-ink-secondary">{p.name}</span>
                        </div>
                      )}
                      <div className="absolute top-2.5 left-2.5">
                        <Badge status={p.availability} />
                      </div>
                      <div className="absolute bottom-2.5 right-2.5 bg-ink/75 backdrop-blur-xs text-white text-[10.5px] font-medium px-2 py-0.5 rounded">
                        {p.category}
                      </div>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="font-heading font-semibold text-[17px] text-ink group-hover:text-forest transition-colors leading-snug mb-1.5">
                          {p.name}
                        </h3>
                        <p className="text-[12.5px] text-ink-muted leading-relaxed line-clamp-2 mb-3">
                          {p.shortDesc}
                        </p>
                      </div>

                      <div className="border-t border-hairline pt-2.5 mt-auto space-y-1 text-[11.5px] text-ink-secondary">
                        <div className="flex justify-between">
                          <span>MOQ:</span>
                          <span className="font-medium text-ink truncate max-w-[140px]">{p.moq}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Packaging:</span>
                          <span className="font-medium text-ink truncate max-w-[140px]">{p.packaging}</span>
                        </div>
                      </div>

                      <div className="pt-3 mt-2 border-t border-hairline/60 flex items-center justify-between text-forest font-semibold text-[12.5px]">
                        <span>View Full Size &amp; Specs</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Bottom Catalog Discovery Banner */}
            <div className="mt-12 p-6 bg-offwhite border border-hairline rounded flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="font-heading font-semibold text-[17px] text-ink">
                  Looking for our complete agricultural export portfolio?
                </h3>
                <p className="text-[13.5px] text-ink-muted mt-0.5">
                  {publicProducts.length > 0
                    ? `Explore all ${publicProducts.length} verified produce specifications in our catalog.`
                    : 'Contact our trade desk to request specifications for Ghanaian white yams, cashew nuts, and oilseeds.'}
                </p>
              </div>
              <a
                href={publicProducts.length > 0 ? '/products' : '#export-inquiry'}
                className="bg-forest hover:bg-forest-dark text-white font-medium text-[13.5px] px-5 py-2.5 rounded transition-colors whitespace-nowrap inline-flex items-center gap-1.5 shrink-0 shadow-xs"
              >
                <span>{publicProducts.length > 0 ? `Explore Full Produce Catalog (${publicProducts.length})` : 'Contact Export Desk'}</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </section>

        {/* D. About Us & Processing Philosophy */}
        <section id="about" className="py-20 lg:py-24 bg-offwhite border-b border-hairline">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-6 space-y-5 reveal-left">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-forest">
                  Origin &amp; Mission
                </p>
                <h2 className="font-heading font-semibold text-[30px] sm:text-[36px] text-ink leading-tight">
                  {infrastructure.headline || 'Value Addition at Origin: Processing Ghanaian Produce in Ghana.'}
                </h2>
                <p className="text-[15px] text-ink-muted leading-relaxed">
                  {infrastructure.description}
                </p>
                {infrastructure.facilityStory && (
                  <p className="text-[15px] text-ink-muted leading-relaxed">
                    {infrastructure.facilityStory}
                  </p>
                )}
                <Link
                  href="/about"
                  className="inline-flex items-center gap-2 text-forest font-semibold text-[14px] hover:underline pt-2"
                >
                  <span>Learn more about our operational model &rarr;</span>
                </Link>
              </div>

              <div className="lg:col-span-6 grid grid-cols-2 gap-3 sm:gap-4 reveal-right">
                {(infrastructure.metrics && infrastructure.metrics.length > 0
                  ? infrastructure.metrics
                  : DEFAULT_INFRASTRUCTURE.metrics
                ).map((m: any, idx: number) => (
                  <div key={idx} className="bg-white border border-hairline rounded-xl p-3.5 sm:p-5 hover-lift">
                    <p className="font-heading font-semibold text-[22px] sm:text-[28px] text-forest tabular-nums">
                      {m.value}
                    </p>
                    <p className="text-[12px] sm:text-[13px] text-ink-muted mt-1 leading-snug">
                      {m.label}
                    </p>
                    {m.subtext && (
                      <p className="text-[10.5px] sm:text-[11px] text-ink-subtle mt-0.5 truncate">
                        {m.subtext}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* E. Sustainability Section */}
        <section id="sustainability" className="py-20 lg:py-24 bg-white border-b border-hairline">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center mb-12">
              <div className="lg:col-span-6 space-y-4 reveal-left">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-forest">
                  Agricultural Sustainability
                </p>
                <h2 className="font-heading font-semibold text-[30px] sm:text-[36px] text-ink leading-tight">
                  {sustainability.headline || 'Rooted in Agriculture. Committed to Our Farming Communities.'}
                </h2>
                <p className="text-[15px] text-ink-muted leading-relaxed">
                  {sustainability.description}
                </p>
                <div className="flex items-center gap-6 pt-2">
                  <div>
                    <span className="font-heading font-bold text-[24px] text-forest">
                      {sustainability.farmerCount || '1,200+'}
                    </span>
                    <p className="text-[12px] text-ink-muted">Partner Smallholders</p>
                  </div>
                  <div className="h-8 w-px bg-hairline" />
                  <div>
                    <span className="font-heading font-bold text-[24px] text-forest">
                      {sustainability.spoilageReduction || '-35%'}
                    </span>
                    <p className="text-[12px] text-ink-muted">Field Loss Reduction</p>
                  </div>
                </div>
                <div className="pt-2">
                  <Link
                    href="/sustainability"
                    className="inline-flex items-center gap-2 text-forest font-semibold text-[14px] hover:underline"
                  >
                    <span>Explore our smallholder partnership model &rarr;</span>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6 reveal-right">
                <div className="aspect-[16/10] overflow-hidden rounded border border-hairline relative group bg-[#EAECE6]">
                  <img
                    src="https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?auto=format&fit=crop&w=1400&q=85"
                    alt="Direct relationships with agricultural farmers in Ghana"
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute bottom-3 left-3 bg-forest/90 backdrop-blur-xs text-white text-[11.5px] font-medium px-3 py-1 rounded">
                    Smallholder Co-Operative Partnership &bull; Guaranteed Off-Take
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-hairline">
              {(sustainability.initiatives && sustainability.initiatives.length > 0
                ? sustainability.initiatives
                : DEFAULT_SUSTAINABILITY.initiatives
              ).map((init: any, idx: number) => (
                <div key={idx} className="p-5 bg-offwhite border border-hairline rounded hover-lift">
                  <h3 className="font-heading font-semibold text-[16px] text-ink mb-1">
                    {`0${idx + 1} / ${init.title}`}
                  </h3>
                  <p className="text-[13px] text-ink-muted leading-relaxed">
                    {init.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* F. Food Safety Section */}
        <section id="food-safety" className="py-20 lg:py-24 bg-offwhite border-b border-hairline">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="max-w-[640px] mb-12 reveal">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-forest mb-2">
                Food Safety &amp; Quality Compliance
              </p>
              <h2 className="font-heading font-semibold text-[30px] sm:text-[36px] text-ink leading-tight">
                Quality and Safety at Every Stage
              </h2>
              <p className="text-[15px] text-ink-muted mt-2">
                Documented process controls from intake wash to cold-chain sea freight dispatch at Port of Tema.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
              <div className="bg-white border border-hairline rounded overflow-hidden hover-lift reveal delay-100 flex flex-col">
                <div className="aspect-[16/10] bg-[#EAECE6] overflow-hidden relative">
                  <img
                    src="https://images.unsplash.com/photo-1605000797499-95a51c5269ae?auto=format&fit=crop&w=600&q=85"
                    alt="Raw agricultural intake and tuber grading"
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <span className="absolute top-2.5 left-2.5 bg-forest text-white text-[10.5px] font-semibold px-2 py-0.5 rounded">
                    Stage 01
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-heading font-semibold text-[16px] text-ink mb-1">
                      Raw Intake Grading
                    </h3>
                    <p className="text-[12.5px] text-ink-muted leading-relaxed">
                      Strict moisture, size, and skin defect screening before entering the sanitization flume.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-hairline rounded overflow-hidden hover-lift reveal delay-200 flex flex-col">
                <div className="aspect-[16/10] bg-[#EAECE6] overflow-hidden relative">
                  <img
                    src="https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=600&q=85"
                    alt="Clean hygienic processing and stainless cutting line"
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <span className="absolute top-2.5 left-2.5 bg-forest text-white text-[10.5px] font-semibold px-2 py-0.5 rounded">
                    Stage 02
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-heading font-semibold text-[16px] text-ink mb-1">
                      Hygienic Slicing
                    </h3>
                    <p className="text-[12.5px] text-ink-muted leading-relaxed">
                      Food-grade stainless machinery with automated steam blanching to inactivate enzymes.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-hairline rounded overflow-hidden hover-lift reveal delay-300 flex flex-col">
                <div className="aspect-[16/10] bg-[#EAECE6] overflow-hidden relative">
                  <img
                    src="https://images.unsplash.com/photo-1584992236310-6edddc08acff?auto=format&fit=crop&w=600&q=85"
                    alt="IQF blast freezing tunnel and temperature control"
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <span className="absolute top-2.5 left-2.5 bg-forest text-white text-[10.5px] font-semibold px-2 py-0.5 rounded">
                    Stage 03
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-heading font-semibold text-[16px] text-ink mb-1">
                      IQF Blast Freezing
                    </h3>
                    <p className="text-[12.5px] text-ink-muted leading-relaxed">
                      Rapid thermal pull-down to -30°C locking cellular crispness and 18-month commercial shelf life.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-hairline rounded overflow-hidden hover-lift reveal delay-400 flex flex-col">
                <div className="aspect-[16/10] bg-[#EAECE6] overflow-hidden relative">
                  <img
                    src="https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=600&q=85"
                    alt="Port of Tema export logistics and container loading"
                    className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <span className="absolute top-2.5 left-2.5 bg-forest text-white text-[10.5px] font-semibold px-2 py-0.5 rounded">
                    Stage 04
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-heading font-semibold text-[16px] text-ink mb-1">
                      PPRSD Inspection
                    </h3>
                    <p className="text-[12.5px] text-ink-muted leading-relaxed">
                      Ghana Ministry of Agriculture phytosanitary inspection and maritime reefer container sealing.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between flex-wrap gap-4 pt-2 reveal">
              <span className="text-[13px] text-ink-muted">
                Official Certification Status:{' '}
                {certifications.slice(0, 4).map((c: any, i: number) => (
                  <span key={c.id || i}>
                    <strong>{c.authority || c.fullName}</strong> ({c.status})
                    {i < Math.min(certifications.length - 1, 3) ? ' • ' : ''}
                  </span>
                ))}
              </span>
              <Link
                href="/food-safety"
                className="text-forest font-semibold text-[13.5px] hover:underline flex items-center gap-1"
              >
                <span>View full compliance register &rarr;</span>
              </Link>
            </div>
          </div>
        </section>

        {/* G. B2B Export Inquiry Form */}
        <section id="export-inquiry" className="py-20 lg:py-24 bg-white">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="max-w-[760px] mx-auto">
              <div className="text-center mb-10 reveal">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-forest mb-2">
                  Trade Desk Inquiries
                </p>
                <h2 className="font-heading font-semibold text-[30px] sm:text-[36px] text-ink mb-2">
                  Request an Export Quotation
                </h2>
                <p className="text-[15px] text-ink-muted">
                  Connect with our Accra export operations team to discuss container specifications, proforma pricing, and delivery schedules.
                </p>
              </div>

              {inquirySuccess ? (
                <div className="bg-offwhite border border-hairline rounded p-8 text-center space-y-4 reveal-scale">
                  <div className="w-12 h-12 rounded-full bg-sage text-forest mx-auto flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6 stroke-[2.5]" />
                  </div>
                  <h3 className="font-heading font-semibold text-[22px] text-ink">
                    Inquiry Successfully Received
                  </h3>
                  <p className="text-[14px] text-ink-muted max-w-[500px] mx-auto leading-relaxed">
                    Thank you, <strong className="text-ink">{inquiryName}</strong>. A trade desk representative will review your request for{' '}
                    <strong className="text-ink">
                      {inquiryQty} {inquiryUnit} of {inquiryProduct}
                    </strong>{' '}
                    and respond to <strong className="text-forest">{inquiryEmail}</strong> with formal proforma terms.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setInquirySuccess(false);
                      setInquiryName('');
                      setInquiryEmail('');
                      setInquiryCompany('');
                      setInquiryMessage('');
                    }}
                    className="inline-block border border-hairline hover:border-forest text-[13px] font-medium px-5 py-2.5 rounded transition-colors"
                  >
                    Submit Another Inquiry
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleInquirySubmit}
                  className="bg-offwhite border border-hairline rounded p-6 sm:p-8 space-y-4 reveal-scale"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[12.5px] font-medium text-ink mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Your full name"
                        value={inquiryName}
                        onChange={(e) => setInquiryName(e.target.value)}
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
                        placeholder="name@company.com"
                        value={inquiryEmail}
                        onChange={(e) => setInquiryEmail(e.target.value)}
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
                        placeholder="e.g. Atlantic Food Imports"
                        value={inquiryCompany}
                        onChange={(e) => setInquiryCompany(e.target.value)}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="block text-[12.5px] font-medium text-ink mb-1">
                        Country / Discharge Port *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Rotterdam, Netherlands"
                        value={inquiryCountry}
                        onChange={(e) => setInquiryCountry(e.target.value)}
                        className="input-field"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-[12.5px] font-medium text-ink mb-1">
                        Product of Interest *
                      </label>
                      <select
                        value={inquiryProduct || (publicProducts[0]?.name ?? 'Custom Agricultural Specification')}
                        onChange={(e) => setInquiryProduct(e.target.value)}
                        className="input-field"
                      >
                        {publicProducts.map((p) => (
                          <option key={p.id} value={p.name}>
                            {p.name}
                          </option>
                        ))}
                        <option value="Custom Agricultural Specification">
                          Custom Agricultural Specification / Other Commodities
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[12.5px] font-medium text-ink mb-1">
                        Estimated Volume
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 500"
                        value={inquiryQty}
                        onChange={(e) => setInquiryQty(e.target.value)}
                        className="input-field"
                      />
                    </div>

                    <div>
                      <label className="block text-[12.5px] font-medium text-ink mb-1">
                        Incoterm Preference
                      </label>
                      <select
                        value={inquiryIncoterm}
                        onChange={(e) => setInquiryIncoterm(e.target.value)}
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
                      Commercial &amp; Packaging Notes
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Specify required packaging geometry, target shipment timing, or private label labeling requirements..."
                      value={inquiryMessage}
                      onChange={(e) => setInquiryMessage(e.target.value)}
                      className="input-field"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submittingInquiry}
                    className="w-full bg-forest hover:bg-forest-dark text-white font-medium py-3 rounded text-[14px] transition-colors shadow-xs inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] disabled:opacity-60"
                  >
                    {submittingInquiry ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Submitting to Export Desk...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span>Submit Export Inquiry</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* Full Size Produce Modal */}
        <ProduceDetailModal
          product={selectedProduce}
          isOpen={Boolean(selectedProduce)}
          onClose={() => setSelectedProduce(null)}
          onInquire={handleInquireProduct}
        />

        {/* Quote Request Modal */}
        <Modal
          isOpen={quoteModalProduct !== null}
          onClose={() => setQuoteModalProduct(null)}
          title={`Request Quotation: ${quoteModalProduct}`}
        >
          <form onSubmit={handleSubmitQuoteModal} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-ink mb-1">Your Name *</label>
                <input
                  type="text"
                  required
                  value={quoteName}
                  onChange={(e) => setQuoteName(e.target.value)}
                  placeholder="Full name"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-ink mb-1">Business Email *</label>
                <input
                  type="email"
                  required
                  value={quoteEmail}
                  onChange={(e) => setQuoteEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="input-field"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-medium text-ink mb-1">Company *</label>
                <input
                  type="text"
                  required
                  value={quoteCompany}
                  onChange={(e) => setQuoteCompany(e.target.value)}
                  placeholder="e.g. Atlantic Food Imports"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-ink mb-1">Incoterm Preference</label>
                <select
                  value={quoteIncoterm}
                  onChange={(e) => setQuoteIncoterm(e.target.value)}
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
              <label className="block text-[12px] font-medium text-ink mb-1">
                Estimated Volume (Cartons)
              </label>
              <input
                type="text"
                value={quoteQty}
                onChange={(e) => setQuoteQty(e.target.value)}
                placeholder="e.g. 500"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-ink mb-1">
                Discharge Port / Packaging Notes
              </label>
              <textarea
                rows={2}
                value={quoteNotes}
                onChange={(e) => setQuoteNotes(e.target.value)}
                placeholder="e.g. Discharge at Rotterdam, need 10kg master cartons with custom barcoding"
                className="input-field"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-hairline mt-4">
              <button
                type="button"
                onClick={() => setQuoteModalProduct(null)}
                className="px-4 py-2.5 rounded border border-hairline text-ink hover:bg-offwhite text-[13px] font-medium transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingQuote}
                className="bg-forest hover:bg-forest-dark text-white text-[13px] font-medium px-5 py-2.5 rounded transition-colors inline-flex items-center gap-2 shadow-xs cursor-pointer active:scale-[0.98] disabled:opacity-60"
              >
                {submittingQuote ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Submit Quotation Request</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </Modal>
      </main>

      <PublicFooter />
    </div>
  );
}
