'use client';

import React, { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { usePlatformStore } from '@/lib/store';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { ProduceDetailModal } from '@/components/public/ProduceDetailModal';
import { QuoteRequestForm } from '@/components/public/QuoteRequestForm';
import { Product } from '@/types';
import { formatPublicProductPricing } from '@/lib/pricing';
import { isProductOutOfStock } from '@/lib/utils';
import { dispatchOpenPublicCart } from '@/components/public/PublicCartDrawer';
import { ArrowRight, Filter, Search, X, Package, ShoppingCart } from 'lucide-react';

interface ProductsCatalogClientProps {
  initialProducts?: Product[];
}

export function ProductsCatalogClient({ initialProducts = [] }: ProductsCatalogClientProps) {
  const { products, addToCartWithQty, syncFromBackend } = usePlatformStore();

  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    void syncFromBackend();
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const qParam = params.get('q');
    if (qParam) {
      Promise.resolve().then(() => setSearchQuery(qParam));
    }
  }, [syncFromBackend]);

  const handlePublicAddToCart = (prod: Product) => {
    if (isProductOutOfStock(prod)) return;
    addToCartWithQty(prod.id, 1, prod.packaging || 'Cartons', {
      name: prod.name,
      availability: prod.availability,
    });
    dispatchOpenPublicCart();
  };
  const [selectedProduct, setSelectedProduct] = useState<string | null>(null);
  const [inspectProduct, setInspectProduct] = useState<Product | null>(null);

  const effectiveProducts = products.length > 0 ? products : initialProducts;

  const publicProducts = useMemo(
    () => effectiveProducts.filter((p) => p.publishedPublic),
    [effectiveProducts]
  );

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
                <span>Ghana Domestic Wholesale &amp; International Export</span>
              </div>
              <h1 className="font-heading font-semibold text-[34px] sm:text-[46px] leading-[1.14] mb-4">
                Ghanaian Agricultural Produce Built for Local &amp; Global Food Service.
              </h1>
              <p className="text-[16px] text-white/90 leading-relaxed">
                Cleaned, calibrated, precision-cut, and cold-chained at origin in Ghana. Standardized carton packaging ready for domestic wholesale delivery and international export freight.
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
                <p className="text-[15px] font-medium text-ink mb-2">No produce matched your criteria.</p>
                <p className="text-[13px] text-ink-muted mb-4">Try clearing your search query or selecting &ldquo;All&rdquo; categories.</p>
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
                      <div className="flex justify-between gap-2">
                        <span className="text-ink-secondary">Pricing:</span>
                        {(() => {
                          const pub = formatPublicProductPricing(p);
                          return (
                            <div className="text-right">
                              <span className="text-forest font-semibold tabular-nums block">
                                {pub.hasPublicPrice && pub.compactLabel
                                  ? pub.compactLabel
                                  : pub.fallbackLabel}
                              </span>
                              {pub.wholesaleCompactLabel && (
                                <span className="text-[11px] text-ink-secondary tabular-nums block">
                                  Bulk: {pub.wholesaleCompactLabel}
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    <div className="pt-3.5 mt-3 border-t border-hairline space-y-2.5 text-[12.5px]">
                      {isProductOutOfStock(p) ? (
                        <button
                          type="button"
                          disabled
                          onClick={(e) => e.stopPropagation()}
                          className="w-full py-2 px-3 rounded bg-offwhite border border-hairline text-ink-muted font-medium cursor-not-allowed"
                        >
                          Currently Out of Stock
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePublicAddToCart(p);
                          }}
                          className="w-full py-2 px-3 rounded bg-forest hover:bg-forest-dark text-white font-semibold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          <span>Add to Cart</span>
                        </button>
                      )}
                      <div className="flex items-center justify-between">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenQuote(p.name);
                          }}
                          className="text-ink-secondary hover:text-forest font-medium cursor-pointer"
                        >
                          Request Bulk Quote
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
                    <td className="py-3.5 px-4">Ghana Growing Regions</td>
                    <td className="py-3.5 px-4">60-80mm length, skinless</td>
                    <td className="py-3.5 px-4">&lt; 1% surface blemish</td>
                    <td className="py-3.5 px-4">Standard 10kg / 20kg Cartons</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-4 font-medium text-ink">IQF Frozen Yam Cubes</td>
                    <td className="py-3.5 px-4">Ghana Growing Regions</td>
                    <td className="py-3.5 px-4">20x20mm diced, blanched</td>
                    <td className="py-3.5 px-4">&lt; 0.5% broken pieces</td>
                    <td className="py-3.5 px-4">Standard 10kg / 20kg Cartons</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-4 font-medium text-ink">Fresh White Yams (Pona)</td>
                    <td className="py-3.5 px-4">Ghana Growing Regions</td>
                    <td className="py-3.5 px-4">2.0kg - 3.5kg per tuber</td>
                    <td className="py-3.5 px-4">Zero mechanical damage</td>
                    <td className="py-3.5 px-4">Ventilated Wholesale Cartons</td>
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
        {selectedProduct && (
          <QuoteRequestForm
            fixedProductName={selectedProduct}
            compact
            onCancel={() => setSelectedProduct(null)}
            onDone={() => setSelectedProduct(null)}
          />
        )}
      </Modal>

      {/* Full Size Produce Modal */}
      <ProduceDetailModal
        product={inspectProduct}
        isOpen={Boolean(inspectProduct)}
        onClose={() => setInspectProduct(null)}
        onInquire={(name) => handleOpenQuote(name)}
        onAddToCart={(prod) => {
          setInspectProduct(null);
          handlePublicAddToCart(prod);
        }}
      />

      <PublicFooter />
    </div>
  );
}
