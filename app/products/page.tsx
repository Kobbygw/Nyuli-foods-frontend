'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { usePlatformStore } from '@/lib/store';
import { api } from '@/lib/api';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { ProduceDetailModal } from '@/components/public/ProduceDetailModal';
import { Product } from '@/types';
import { ArrowRight, ShoppingCart, Check, Info, Shield, Filter, Eye, Search, X, Send, Loader2, Package } from 'lucide-react';
import { INCOTERMS } from '@/lib/constants';
import { DEFAULT_PRODUCT_IMAGE } from '@/lib/transformers';

export default function ProductsPublicPage() {
  const { products } = usePlatformStore();
  const { showToast } = useToast();

  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const qParam = params.get('q');
    if (qParam) {
      setSearchQuery(qParam);
    }
  }, []);
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);
  const [inspectProduct, setInspectProduct] = useState<Product | null>(null);

  // Quote Modal Form State
  const [quoteName, setQuoteName] = useState('');
  const [quoteEmail, setQuoteEmail] = useState('');
  const [quoteCompany, setQuoteCompany] = useState('');
  const [quoteQty, setQuoteQty] = useState('500');
  const [quoteIncoterm, setQuoteIncoterm] = useState<string>(INCOTERMS[0]);
  const [quoteNotes, setQuoteNotes] = useState('');

  const publicProducts = products.filter((p) => p.publishedPublic);
  
  const categories = useMemo(() => {
    const set = new Set(publicProducts.map((p) => p.category));
    return ['All', ...Array.from(set)];
  }, [publicProducts]);

  const filteredProducts = useMemo(() => {
    return publicProducts.filter((p) => {
      const matchesCategory = activeCategory === 'All' || p.category === activeCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        q === '' ||
        p.name.toLowerCase().includes(q) ||
        p.shortDesc.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.processingType.toLowerCase().includes(q) ||
        p.packaging.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [publicProducts, activeCategory, searchQuery]);

  const handleOpenQuote = (productName: string) => {
    setSelectedProduct(productName);
  };

  const [submittingQuote, setSubmittingQuote] = useState(false);

  const handleSubmitQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setSubmittingQuote(true);
    try {
      await api.inquiries.create({
        name: quoteName.trim(),
        email: quoteEmail.trim(),
        company: quoteCompany.trim(),
        country: 'Export Destination',
        product: selectedProduct,
        quantity: quoteQty.trim() || '500',
        unit: 'Cartons (10kg)',
        incoterm: quoteIncoterm,
        message: quoteNotes.trim(),
      });
      showToast(
        `Quotation request for ${quoteQty} Cartons of ${selectedProduct} submitted. Our trade desk will contact ${quoteEmail} within 24 hours.`
      );
      setSelectedProduct(null);
      setQuoteName('');
      setQuoteEmail('');
      setQuoteCompany('');
      setQuoteNotes('');
    } catch (err: any) {
      console.error('Quote submit error:', err);
      showToast(err.message || 'Unable to submit quotation request.', 'error');
    } finally {
      setSubmittingQuote(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-ink flex flex-col w-full max-w-full overflow-x-clip">
      <PublicHeader />

      <main className="flex-1 w-full max-w-full overflow-x-clip">
        {/* Page Hero */}
        <section className="relative min-h-[480px] lg:min-h-[520px] flex items-center bg-forest-dark text-white overflow-hidden pt-28 pb-16 sm:py-18 lg:py-24">
          <img
            src="https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1800&q=85"
            alt="Commercial agricultural produce and export market supply"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#06180F]/95 via-[#06180F]/80 to-[#06180F]/45" />

          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10 relative z-10 w-full">
            <div className="max-w-[720px]">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-xs border border-white/20 rounded text-[12px] font-medium text-gold mb-4">
                <span>Export Produce Specifications &bull; FOB &amp; CIF</span>
              </div>
              <h1 className="font-heading font-semibold text-[34px] sm:text-[46px] leading-[1.14] mb-4">
                Ghanaian Agricultural Produce Built for Global Food Service.
              </h1>
              <p className="text-[16px] text-white/90 leading-relaxed">
                Cleaned, calibrated, precision-cut, and blast-frozen at origin. Standardized carton packaging optimized for 40ft High Cube reefer sea freight.
              </p>
            </div>
          </div>
        </section>

        {/* Filter Controls & Produce Grid */}
        <section className="py-16 lg:py-20 bg-white">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
            {/* Search & Filter Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-10 pb-6 border-b border-hairline">
              {/* Category Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[12.5px] font-semibold text-ink-muted uppercase tracking-wider mr-1 flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-forest" />
                  Categories:
                </span>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3 py-1.5 rounded text-[12.5px] font-medium transition-colors ${
                      activeCategory === cat
                        ? 'bg-forest text-white shadow-xs'
                        : 'bg-offwhite text-ink hover:bg-hairline/60'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Search Box & Counter */}
              <div className="flex items-center gap-3">
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-ink-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search produce or origin..."
                    className="w-full pl-9 pr-8 py-2 text-[13px] bg-offwhite border border-hairline rounded focus:outline-hidden focus:border-forest focus:bg-white transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-secondary hover:text-ink"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <span className="text-[12.5px] text-ink-muted whitespace-nowrap hidden sm:inline">
                  <strong className="text-ink font-semibold">{filteredProducts.length}</strong> specifications
                </span>
              </div>
            </div>

            {/* Produce Cards - Compact 3-Column Grid */}
            {filteredProducts.length === 0 ? (
              <div className="text-center py-16 bg-offwhite border border-hairline rounded p-8">
                <p className="text-[15px] font-medium text-ink mb-2">No export produce matched your criteria.</p>
                <p className="text-[13px] text-ink-muted mb-4">Try clearing your search query or selecting "All" categories.</p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('All');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 bg-forest text-white text-[13px] font-medium rounded hover:bg-forest-dark transition-colors"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {filteredProducts.map((p) => (
                <article
                  key={p.id}
                  onClick={() => setInspectProduct(p)}
                  className="bg-white border border-hairline rounded overflow-hidden flex flex-col group hover:border-forest/50 hover:shadow-md transition-all duration-300 cursor-pointer reveal"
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
                    <div className="absolute top-3 left-3">
                      <Badge status={p.availability} />
                    </div>
                    <div className="absolute bottom-3 right-3 bg-ink/75 backdrop-blur-xs text-white text-[11px] font-medium px-2 py-0.5 rounded">
                      {p.category}
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-heading font-semibold text-[19px] text-ink group-hover:text-forest transition-colors leading-snug mb-1.5">
                        {p.name}
                      </h3>
                      <p className="text-[13px] text-ink-muted leading-relaxed line-clamp-2 mb-4">
                        {p.shortDesc}
                      </p>
                    </div>

                    <div className="border-t border-hairline pt-3 mt-auto space-y-1.5 text-[12px] bg-offwhite/50 p-2.5 rounded">
                      <div className="flex justify-between">
                        <span className="text-ink-secondary">Packaging:</span>
                        <span className="text-ink font-medium truncate max-w-[170px]">{p.packaging}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-secondary">Minimum Order:</span>
                        <span className="text-ink font-medium">{p.moq}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-secondary">Commercial Basis:</span>
                        <span className="text-forest font-semibold">{p.priceMode}</span>
                      </div>
                    </div>

                    <div className="pt-3.5 mt-3 border-t border-hairline flex items-center justify-between text-[12.5px]">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenQuote(p.name);
                        }}
                        className="text-ink-secondary hover:text-forest font-medium"
                      >
                        Request Quote
                      </button>
                      <Link
                        href={`/products/${encodeURIComponent(p.id)}`}
                        onClick={(e) => e.stopPropagation()}
                        className="text-forest font-semibold inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform hover:underline"
                      >
                        <span>Full Specs</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            )}
          </div>
        </section>

        {/* Technical Produce Specifications Table */}
        <section className="py-16 lg:py-20 bg-offwhite border-t border-hairline reveal">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="max-w-[640px] mb-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-forest mb-1">
                Standardization Metrics
              </p>
              <h2 className="font-heading font-semibold text-[26px] sm:text-[30px] text-ink">
                Export Quality &amp; Grading Standards
              </h2>
            </div>

            <div className="bg-white border border-hairline rounded overflow-x-auto">
              <table className="w-full text-left text-[13.5px] border-collapse min-w-[700px]">
                <thead>
                  <tr className="bg-offwhite border-b border-hairline text-ink font-semibold text-[12px] uppercase tracking-wider">
                    <th className="py-3 px-4">Produce Spec</th>
                    <th className="py-3 px-4">Origin Region</th>
                    <th className="py-3 px-4">Calibration &amp; Sizing</th>
                    <th className="py-3 px-4">Tolerances</th>
                    <th className="py-3 px-4">Container Payload</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline text-ink-muted">
                  <tr>
                    <td className="py-3.5 px-4 font-medium text-ink">IQF Frozen Yam Wedges</td>
                    <td className="py-3.5 px-4">Atebubu / Brong-Ahafo</td>
                    <td className="py-3.5 px-4">60-80mm length, skinless</td>
                    <td className="py-3.5 px-4">&lt; 1% surface blemish</td>
                    <td className="py-3.5 px-4">2,200 ctns / 40ft Reefer</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-4 font-medium text-ink">IQF Frozen Yam Cubes</td>
                    <td className="py-3.5 px-4">Afram Plains</td>
                    <td className="py-3.5 px-4">20x20mm diced, blanched</td>
                    <td className="py-3.5 px-4">&lt; 0.5% broken pieces</td>
                    <td className="py-3.5 px-4">2,400 ctns / 40ft Reefer</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-4 font-medium text-ink">Fresh Export White Yams (Pona)</td>
                    <td className="py-3.5 px-4">Techiman / Northern Belt</td>
                    <td className="py-3.5 px-4">2.0kg - 3.5kg per tuber</td>
                    <td className="py-3.5 px-4">Zero mechanical damage</td>
                    <td className="py-3.5 px-4">1,800 ctns / 40ft Reefer</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Private Label & Custom Cut Callout */}
        <section className="bg-white py-16 border-t border-hairline">
          <div className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10">
            <div className="border-l-4 border-gold pl-6 sm:pl-8 max-w-[750px]">
              <h3 className="font-heading font-semibold text-[22px] sm:text-[26px] text-ink mb-2">
                Need Custom Cut Dimensions or Private Label Packaging?
              </h3>
              <p className="text-[14.5px] text-ink-muted leading-relaxed mb-4">
                Our processing plant in Ghana supports bespoke industrial cutting specs (julienne strips, disc slices, puree chips) and co-packing under your proprietary retail or food service brand.
              </p>
              <Link
                href="/contact"
                className="inline-flex items-center gap-1.5 text-forest font-semibold text-[13.5px] hover:underline"
              >
                <span>Discuss bespoke specifications with our trade desk</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Quote Request Modal */}
      <Modal
        isOpen={selectedProduct !== null}
        onClose={() => setSelectedProduct(null)}
        title={`Request Quotation: ${selectedProduct}`}
      >
        <form onSubmit={handleSubmitQuote} className="space-y-4">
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
              onClick={() => setSelectedProduct(null)}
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

      {/* Full Size Produce Modal */}
      <ProduceDetailModal
        product={inspectProduct}
        isOpen={Boolean(inspectProduct)}
        onClose={() => setInspectProduct(null)}
        onInquire={(name) => handleOpenQuote(name)}
      />

      <PublicFooter />
    </div>
  );
}
