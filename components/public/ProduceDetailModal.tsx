'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { SpecSheetDownloadButton } from '@/components/public/SpecSheetDownloadButton';
import { isProductOutOfStock } from '@/lib/utils';
import { CurrencyType, Product } from '@/types';
import { formatProductRateSummary, formatPublicProductPricing } from '@/lib/pricing';
import {
  ArrowRight,
  Package,
  Layers,
  Thermometer,
  Clock,
  MapPin,
  CheckCircle2,
  ShoppingCart,
  Send,
  X,
  Sparkles,
} from 'lucide-react';

export interface ProduceDetailModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onInquire?: (productName: string) => void;
  onAddToCart?: (product: Product) => void;
  isBuyerPortal?: boolean;
  currency?: CurrencyType;
  allowWholesale?: boolean;
}

export function ProduceDetailModal({
  product,
  isOpen,
  onClose,
  onInquire,
  onAddToCart,
  isBuyerPortal = false,
  currency,
  allowWholesale = true,
}: ProduceDetailModalProps) {
  const [activeImage, setActiveImage] = useState<string>('');
  const [cachedProduct, setCachedProduct] = useState<Product | null>(product);

  // Retain product details during closing transition when parent unsets product
  useEffect(() => {
    if (product) {
      setCachedProduct(product);
      setActiveImage('');
    }
  }, [product]);

  const activeProduct = product || cachedProduct;
  if (!activeProduct) return null;

  const currentImage = activeImage || activeProduct.image;

  const handleInquire = () => {
    onClose();
    if (onInquire) {
      onInquire(activeProduct.name);
    }
  };

  const handleAdd = () => {
    if (onAddToCart) {
      onAddToCart(activeProduct);
    }
  };

  return (
    <Modal
      isOpen={Boolean(product && isOpen)}
      onClose={onClose}
      title={activeProduct.name}
      maxWidth="xl"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6 p-0.5 items-start">
        {/* Left Column: Image & Gallery */}
        <div className="md:col-span-5 space-y-3">
          <div className="aspect-[4/3] rounded-xl overflow-hidden bg-offwhite border border-hairline relative">
            {currentImage ? (
              <img
                src={currentImage}
                alt={activeProduct.name}
                className="w-full h-full object-cover transition-all duration-300"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-offwhite text-forest/40 p-4">
                <Package className="w-12 h-12 mb-2" />
                <span className="text-[12px] font-medium text-ink-secondary">{activeProduct.name}</span>
              </div>
            )}
            <div className="absolute top-2.5 left-2.5">
              <Badge status={activeProduct.availability} />
            </div>
          </div>

          {/* Gallery Thumbnails */}
          {activeProduct.gallery && activeProduct.gallery.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1 touch-pan-x">
              {activeProduct.gallery.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImage(img)}
                  className={`w-16 h-12 rounded-lg overflow-hidden border shrink-0 transition-all ${
                    currentImage === img
                      ? 'border-forest ring-2 ring-forest/20'
                      : 'border-hairline hover:border-forest/50'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Origin Badge */}
          <div className="p-3 bg-offwhite border border-hairline rounded-xl text-[12px] space-y-1">
            <div className="flex items-center gap-1.5 text-forest font-semibold">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>Origin: Republic of Ghana</span>
            </div>
            <p className="text-ink-secondary text-[11.5px] leading-relaxed">
              Dispatched ex-Port of Tema under Ministry of Food &amp; Agriculture (PPRSD) phytosanitary certification.
            </p>
          </div>
        </div>

        {/* Right Column: Full Specifications */}
        <div className="md:col-span-7 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-forest bg-sage px-2 py-0.5 rounded">
                {activeProduct.category}
              </span>
              <span className="text-[12px] text-ink-secondary font-medium">
                {activeProduct.packagingType}
              </span>
            </div>

            <h3 className="font-heading font-semibold text-[20px] sm:text-[24px] text-ink leading-tight">
              {activeProduct.name}
            </h3>

            <p className="text-[13px] sm:text-[13.5px] text-ink-secondary mt-2 leading-relaxed">
              {activeProduct.fullDesc || activeProduct.shortDesc}
            </p>
          </div>

          {/* Specifications Table */}
          <div className="border border-hairline rounded-xl overflow-hidden text-[12.5px] bg-white divide-y divide-hairline">
            <div className="px-3.5 py-2 flex justify-between items-center bg-offwhite/50">
              <span className="text-ink-secondary font-medium">Processing Method:</span>
              <span className="text-ink font-semibold text-right max-w-[200px] sm:max-w-[260px] truncate">
                {activeProduct.processingType}
              </span>
            </div>
            <div className="px-3.5 py-2 flex justify-between items-center">
              <span className="text-ink-secondary font-medium">Export Packaging:</span>
              <span className="text-ink font-semibold text-right max-w-[200px] sm:max-w-[260px] truncate">
                {activeProduct.packaging}
              </span>
            </div>
            <div className="px-3.5 py-2 flex justify-between items-center bg-offwhite/50">
              <span className="text-ink-secondary font-medium">Minimum Order (MOQ):</span>
              <span className="text-ink font-semibold text-right">
                {activeProduct.moq}
              </span>
            </div>
            <div className="px-3.5 py-2 flex justify-between items-center">
              <span className="text-ink-secondary font-medium">Storage Standard:</span>
              <span className="text-ink font-semibold text-right max-w-[200px] sm:max-w-[260px] truncate">
                {activeProduct.storage}
              </span>
            </div>
            <div className="px-3.5 py-2 flex justify-between items-center bg-offwhite/50">
              <span className="text-ink-secondary font-medium">Shelf Life:</span>
              <span className="text-ink font-semibold text-right">
                {activeProduct.shelfLife}
              </span>
            </div>
            <div className="px-3.5 py-2 flex justify-between items-center gap-3">
              <span className="text-ink-secondary font-medium">Commercial Pricing:</span>
              {(() => {
                if (isBuyerPortal) {
                  const resolvedCurrency: CurrencyType =
                    currency || (activeProduct.priceGhs && !activeProduct.priceUsd ? 'GHS' : 'USD');
                  const rate = formatProductRateSummary(activeProduct, resolvedCurrency, allowWholesale);
                  const fallback =
                    (activeProduct.priceMode || '').trim().toLowerCase() === 'calculated'
                      ? 'Quote on Proforma'
                      : activeProduct.priceMode || 'Request a Quote';
                  return (
                    <span className="text-forest font-semibold text-right tabular-nums">
                      {rate.unitRateLabel ? (
                        <>
                          {rate.unitRateLabel}
                          {rate.cartonRateLabel && (
                            <span className="block text-[11px] font-normal text-ink-secondary">
                              {rate.cartonRateLabel}
                            </span>
                          )}
                          {allowWholesale && rate.wholesaleLabel && (
                            <span className="block text-[11px] font-medium text-forest">
                              Bulk: {rate.wholesaleLabel}
                            </span>
                          )}
                          {!allowWholesale && (
                            <Link
                              href="/portal/settings#upgrade"
                              onClick={onClose}
                              className="block text-[11px] font-medium text-forest hover:underline mt-0.5"
                            >
                              Upgrade to Company for Wholesale Rates &rarr;
                            </Link>
                          )}
                        </>
                      ) : (
                        fallback
                      )}
                    </span>
                  );
                }

                const pub = formatPublicProductPricing(activeProduct);
                if (pub.hasPublicPrice && pub.compactLabel) {
                  return (
                    <span className="text-forest font-semibold text-right tabular-nums">
                      {pub.compactLabel}
                      {(pub.ghs.cartonRateLabel || pub.usd.cartonRateLabel) && (
                        <span className="block text-[11px] font-normal text-ink-secondary">
                          {[pub.ghs.cartonRateLabel, pub.usd.cartonRateLabel]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      )}
                    </span>
                  );
                }

                return (
                  <span className="text-forest font-semibold text-right">
                    {pub.fallbackLabel}
                  </span>
                );
              })()}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-wrap">
            {isBuyerPortal ? (
              <>
                {isProductOutOfStock(activeProduct) ? (
                  <button
                    type="button"
                    disabled
                    className="flex-1 bg-offwhite border border-hairline text-ink-muted text-[13px] font-medium py-2.5 px-4 rounded-xl inline-flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <span>Currently Out of Stock</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleAdd}
                    className="flex-1 bg-forest hover:bg-forest-dark text-white text-[13px] font-medium py-2.5 px-4 rounded-xl transition-colors inline-flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>Add to Order Cart</span>
                  </button>
                )}
                <SpecSheetDownloadButton
                  productId={activeProduct.id}
                  productName={activeProduct.name}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-xl border border-hairline text-ink text-[12.5px] font-medium hover:border-forest hover:bg-offwhite transition-colors cursor-pointer"
                />
                <Link
                  href="/portal/checkout"
                  onClick={onClose}
                  className="text-center py-2.5 px-4 rounded-xl border border-hairline text-ink text-[13px] font-medium hover:border-forest hover:bg-offwhite transition-colors"
                >
                  Checkout
                </Link>
              </>
            ) : (
              <>
                {onAddToCart && (
                  isProductOutOfStock(activeProduct) ? (
                    <button
                      type="button"
                      disabled
                      className="flex-1 bg-offwhite border border-hairline text-ink-muted text-[13px] font-medium py-2.5 px-4 rounded-xl inline-flex items-center justify-center gap-2 cursor-not-allowed"
                    >
                      <span>Currently Out of Stock</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleAdd}
                      className="flex-1 bg-forest hover:bg-forest-dark text-white text-[13px] sm:text-[13.5px] font-semibold py-2.5 px-4 rounded-xl transition-all inline-flex items-center justify-center gap-2 shadow-xs hover:shadow-sm cursor-pointer active:scale-[0.99]"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      <span>Add to Cart</span>
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={handleInquire}
                  className={
                    onAddToCart
                      ? 'py-2.5 px-4 rounded-xl border border-forest text-forest hover:bg-sage/40 text-[13px] font-medium transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer'
                      : 'flex-1 bg-forest hover:bg-forest-dark text-white text-[13px] sm:text-[13.5px] font-medium py-2.5 px-4 rounded-xl transition-all inline-flex items-center justify-center gap-2 shadow-xs hover:shadow-sm cursor-pointer active:scale-[0.99]'
                  }
                >
                  <Send className="w-4 h-4" />
                  <span>{onAddToCart ? 'Request Bulk Quote' : 'Request Official Quotation'}</span>
                </button>
                <SpecSheetDownloadButton
                  productId={activeProduct.id}
                  productName={activeProduct.name}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3.5 rounded-xl border border-hairline text-ink text-[12.5px] font-medium hover:border-forest hover:bg-offwhite transition-colors cursor-pointer"
                />
              </>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
