'use client';

import React, { Suspense, useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { getBuyerCapabilities } from '@/lib/buyer-capabilities';
import { formatProductRateSummary } from '@/lib/pricing';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/ui/Toast';
import { ProduceDetailModal } from '@/components/public/ProduceDetailModal';
import { Product } from '@/types';
import { cn } from '@/lib/utils';
import { Filter, Search, X, Check, Eye, Package } from 'lucide-react';

function BuyerCatalogContent({ initialQuery }: { initialQuery: string }) {
  const { products, buyers, user, addToCartWithQty, syncFromBackend } = usePlatformStore();
  const { showToast } = useToast();

  const currentBuyer = buyers.find(
    (b) => (user.buyerId && b.id === user.buyerId) || (user.email && b.email === user.email)
  );
  const caps = getBuyerCapabilities(currentBuyer);

  useEffect(() => {
    syncFromBackend().catch(() => {});
  }, [syncFromBackend]);

  const [search, setSearch] = useState(initialQuery);
  const [category, setCategory] = useState('ALL');
  const [availability, setAvailability] = useState('ALL');
  const [packaging, setPackaging] = useState('ALL');
  const [inspectProduct, setInspectProduct] = useState<Product | null>(null);
  const [mobileFiltersExpanded, setMobileFiltersExpanded] = useState(false);

  const buyerProducts = useMemo(
    () => products.filter((p) => p.publishedBuyer ?? true),
    [products]
  );

  // Dynamic categories from published products
  const categories = useMemo(() => {
    const set = new Set(buyerProducts.map((p) => p.category).filter(Boolean));
    return Array.from(set);
  }, [buyerProducts]);

  const packagingTypes = useMemo(() => {
    const set = new Set(buyerProducts.map((p) => p.packagingType).filter(Boolean));
    return Array.from(set);
  }, [buyerProducts]);

  const filteredProducts = useMemo(() => {
    return buyerProducts.filter((p) => {
      const q = search.trim().toLowerCase();
      const name = (p.name || '').toLowerCase();
      const desc = (p.shortDesc || '').toLowerCase();
      const cat = p.category || '';
      const pack = p.packagingType || '';

      const matchSearch = !q || name.includes(q) || desc.includes(q);
      const matchCat = category === 'ALL' || cat === category;
      const matchAvail = availability === 'ALL' || p.availability === availability;
      const matchPack = packaging === 'ALL' || pack === packaging;

      return matchSearch && matchCat && matchAvail && matchPack;
    });
  }, [buyerProducts, search, category, availability, packaging]);

  const hasActiveFilters = Boolean(
    search.trim() || category !== 'ALL' || availability !== 'ALL' || packaging !== 'ALL'
  );

  const clearFilters = () => {
    setSearch('');
    setCategory('ALL');
    setAvailability('ALL');
    setPackaging('ALL');
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-heading font-semibold text-[22px] text-ink">
            {caps.navLabels.catalog}
          </h2>
          <p className="text-[13.5px] text-ink-secondary mt-0.5">
            {caps.isDomestic
              ? caps.isIndividual
                ? 'Browse fresh and frozen produce priced at standard retail rates in GHS (up to 20 cartons per order) for Ghana cold-chain delivery or Kumasi depot pickup.'
                : 'Browse wholesale produce priced in GHS with bulk carton tiers and Ghana cold-chain distribution.'
              : caps.isIndividual
              ? 'Browse export-grade produce priced at standard retail rates in USD for personal air express delivery (up to 20 cartons per order).'
              : 'Browse commercial export produce priced in USD with bulk container tiers and full phytosanitary compliance.'}
          </p>
        </div>
        <div className="text-[12.5px] text-ink-muted">
          Showing <strong className="text-ink font-semibold">{filteredProducts.length}</strong> of{' '}
          {buyerProducts.length} verified products
        </div>
      </div>

      {/* Main Catalog Layout with Vertical Filter Sidebar */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Mobile Filter Toggle Header Button */}
        <div className="w-full lg:hidden bg-white border border-hairline rounded p-3.5 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-forest" />
            <span className="font-heading font-semibold text-[14.5px] text-ink">Catalog Filters &amp; Search</span>
            {hasActiveFilters && (
              <span className="text-[10.5px] font-semibold uppercase tracking-wider text-forest bg-sage px-1.5 py-0.5 rounded">
                Active
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-[12px] font-semibold text-forest underline mr-1"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileFiltersExpanded(!mobileFiltersExpanded)}
              className="text-[12.5px] font-semibold text-forest bg-sage/60 hover:bg-sage px-3 py-1.5 rounded transition-colors"
            >
              {mobileFiltersExpanded ? 'Hide Filters' : 'Show Filters'}
            </button>
          </div>
        </div>

        {/* Left Column: Vertical Filter Panel */}
        <aside
          className={cn(
            'w-full lg:w-64 xl:w-72 shrink-0 bg-white border border-hairline rounded p-5 space-y-6 lg:sticky lg:top-[88px] shadow-2xs transition-all',
            mobileFiltersExpanded ? 'block' : 'hidden lg:block'
          )}
        >
          {/* Filter Header */}
          <div className="flex items-center justify-between pb-3 border-b border-hairline">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-forest" />
              <h3 className="font-heading font-semibold text-[15px] text-ink">Filters</h3>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-[12px] font-semibold text-forest hover:underline cursor-pointer"
              >
                Reset All
              </button>
            )}
          </div>

          {/* Search Box */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-secondary">
              Search Produce
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-ink-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Name or keyword..."
                className="w-full pl-9 pr-7 py-2 text-[13px] bg-offwhite border border-hairline rounded focus:outline-hidden focus:border-forest focus:bg-white transition-colors"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-secondary hover:text-ink cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Category Filter */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-secondary">
                Category
              </label>
              {category !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setCategory('ALL')}
                  className="text-[11px] text-forest hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setCategory('ALL')}
                className={cn(
                  'w-full flex items-center justify-between px-2.5 py-1.5 rounded text-[12.5px] font-medium transition-colors text-left cursor-pointer',
                  category === 'ALL'
                    ? 'bg-forest text-white shadow-xs'
                    : 'text-ink-muted hover:bg-offwhite hover:text-ink'
                )}
              >
                <span>All Categories</span>
                <span className={cn('text-[11px]', category === 'ALL' ? 'text-white/80' : 'text-ink-secondary')}>
                  {buyerProducts.length}
                </span>
              </button>
              {categories.map((c) => {
                const count = buyerProducts.filter((p) => p.category === c).length;
                const isSelected = category === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    className={cn(
                      'w-full flex items-center justify-between px-2.5 py-1.5 rounded text-[12.5px] font-medium transition-colors text-left cursor-pointer',
                      isSelected
                        ? 'bg-forest text-white shadow-xs'
                        : 'text-ink-muted hover:bg-offwhite hover:text-ink'
                    )}
                  >
                    <span className="truncate pr-2">{c}</span>
                    <span className={cn('text-[11px] tabular-nums', isSelected ? 'text-white/80' : 'text-ink-secondary')}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Availability Filter */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-secondary">
                Availability
              </label>
              {availability !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setAvailability('ALL')}
                  className="text-[11px] text-forest hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="space-y-1">
              {[
                { value: 'ALL', label: 'All Availability' },
                { value: 'In Stock', label: 'In Stock' },
                { value: 'Seasonal', label: 'Seasonal' },
                { value: 'Out of Stock', label: 'Out of Stock' },
              ].map((opt) => {
                const count =
                  opt.value === 'ALL'
                    ? buyerProducts.length
                    : buyerProducts.filter((p) => p.availability === opt.value).length;
                const isSelected = availability === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setAvailability(opt.value)}
                    className={cn(
                      'w-full flex items-center justify-between px-2.5 py-1.5 rounded text-[12.5px] font-medium transition-colors text-left cursor-pointer',
                      isSelected
                        ? 'bg-forest text-white shadow-xs'
                        : 'text-ink-muted hover:bg-offwhite hover:text-ink'
                    )}
                  >
                    <span className="truncate">{opt.label}</span>
                    <span className={cn('text-[11px] tabular-nums', isSelected ? 'text-white/80' : 'text-ink-secondary')}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Packaging Filter */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-ink-secondary">
                Packaging Format
              </label>
              {packaging !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setPackaging('ALL')}
                  className="text-[11px] text-forest hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="space-y-1">
              {[
                { value: 'ALL', label: 'All Packaging' },
                ...packagingTypes.map((pt) => ({ value: pt, label: pt })),
              ].map((opt) => {
                const count =
                  opt.value === 'ALL'
                    ? buyerProducts.length
                    : buyerProducts.filter((p) => p.packagingType === opt.value).length;
                const isSelected = packaging === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPackaging(opt.value)}
                    className={cn(
                      'w-full flex items-center justify-between px-2.5 py-1.5 rounded text-[12.5px] font-medium transition-colors text-left cursor-pointer',
                      isSelected
                        ? 'bg-forest text-white shadow-xs'
                        : 'text-ink-muted hover:bg-offwhite hover:text-ink'
                    )}
                  >
                    <span className="truncate pr-2">{opt.label}</span>
                    <span className={cn('text-[11px] tabular-nums', isSelected ? 'text-white/80' : 'text-ink-secondary')}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filter Footer Info */}
          <div className="pt-3 border-t border-hairline text-[12px] text-ink-secondary flex items-center justify-between">
            <span>Showing:</span>
            <span className="font-semibold text-ink">
              {filteredProducts.length} of {buyerProducts.length} items
            </span>
          </div>
        </aside>

        {/* Right Column: Active Chips & Product Grid */}
        <div className="flex-1 min-w-0 w-full space-y-4">
          {/* Active Filters Pill Bar */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2 p-3 bg-white border border-hairline rounded text-[12.5px]">
              <span className="text-ink-secondary text-[11.5px] font-semibold uppercase tracking-wider mr-1">
                Active Filters:
              </span>
              {search.trim() && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-offwhite border border-hairline rounded text-ink">
                  <span>Search: &ldquo;{search}&rdquo;</span>
                  <button type="button" onClick={() => setSearch('')} className="hover:text-forest">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {category !== 'ALL' && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-offwhite border border-hairline rounded text-ink">
                  <span>Category: {category}</span>
                  <button type="button" onClick={() => setCategory('ALL')} className="hover:text-forest">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {availability !== 'ALL' && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-offwhite border border-hairline rounded text-ink">
                  <span>Availability: {availability}</span>
                  <button type="button" onClick={() => setAvailability('ALL')} className="hover:text-forest">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {packaging !== 'ALL' && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-offwhite border border-hairline rounded text-ink">
                  <span>Packaging: {packaging}</span>
                  <button type="button" onClick={() => setPackaging('ALL')} className="hover:text-forest">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              <button
                type="button"
                onClick={clearFilters}
                className="text-forest hover:underline font-semibold ml-auto text-[12px] cursor-pointer"
              >
                Clear All
              </button>
            </div>
          )}

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-hairline rounded p-12 text-center">
              <p className="font-heading font-semibold text-[16px] text-ink mb-1">
                No matching products found
              </p>
              <p className="text-[13.5px] text-ink-secondary mb-4">
                Adjust your search criteria or clear active filters in the sidebar.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="border border-forest text-forest text-[13px] font-medium px-4 py-2 rounded hover:bg-forest hover:text-white transition-colors cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredProducts.map((p) => (
                <article
                  key={p.id}
                  onClick={() => setInspectProduct(p)}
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
                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-heading font-semibold text-[17px] text-ink group-hover:text-forest transition-colors leading-snug mb-1.5">
                        {p.name}
                      </h3>
                      <p className="text-[12.5px] text-ink-secondary leading-relaxed line-clamp-2 mb-3">
                        {p.shortDesc}
                      </p>
                    </div>

                    <div className="border-t border-hairline pt-2.5 mt-auto space-y-1 text-[11.5px] text-ink-secondary">
                      <div className="flex justify-between">
                        <span>Packaging:</span>
                        <span className="text-ink font-medium truncate max-w-[150px]">{p.packaging}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>MOQ:</span>
                        <span className="text-ink font-medium">{p.moq}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Pricing:</span>
                        {(() => {
                          const rate = formatProductRateSummary(
                            p,
                            caps.currency,
                            caps.canAccessWholesalePricing
                          );
                          const fallback =
                            (p.priceMode || '').trim().toLowerCase() === 'calculated'
                              ? 'Quote on Proforma'
                              : p.priceMode || 'Request a Quote';
                          return (
                            <span className="text-forest font-semibold tabular-nums text-right">
                              {rate.unitRateLabel || fallback}
                            </span>
                          );
                        })()}
                      </div>
                    </div>

                    <div className="pt-3 mt-3 border-t border-hairline/60">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setInspectProduct(p);
                        }}
                        className="w-full bg-forest hover:bg-forest-dark text-white text-[12.5px] font-medium py-2 rounded transition-colors text-center shadow-xs cursor-pointer"
                      >
                        View Full Size &amp; Specs
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Full Size Produce Modal */}
      <ProduceDetailModal
        product={inspectProduct}
        isOpen={Boolean(inspectProduct)}
        onClose={() => setInspectProduct(null)}
        isBuyerPortal={true}
        currency={caps.currency}
        allowWholesale={caps.canAccessWholesalePricing}
        onAddToCart={(prod) => {
          addToCartWithQty(prod.id, caps.defaultCartonQty, prod.packaging);
          showToast(
            `Added ${caps.defaultCartonQty} carton${caps.defaultCartonQty === 1 ? '' : 's'} of ${prod.name} to your Order Cart.`
          );
          setInspectProduct(null);
        }}
      />
    </div>
  );
}

function BuyerCatalogWithParams() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  return <BuyerCatalogContent key={initialQuery} initialQuery={initialQuery} />;
}

export default function BuyerCatalogPage() {
  return (
    <Suspense fallback={null}>
      <BuyerCatalogWithParams />
    </Suspense>
  );
}