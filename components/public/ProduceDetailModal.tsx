'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { Product } from '@/types';
import { DEFAULT_PRODUCT_IMAGE } from '@/lib/transformers';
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
}

export function ProduceDetailModal({
  product,
  isOpen,
  onClose,
  onInquire,
  onAddToCart,
  isBuyerPortal = false,
}: ProduceDetailModalProps) {
  const [activeImage, setActiveImage] = useState<string>('');

  if (!product) return null;

  const currentImage = activeImage || product.image;

  const handleInquire = () => {
    onClose();
    if (onInquire) {
      onInquire(product.name);
    }
  };

  const handleAdd = () => {
    if (onAddToCart) {
      onAddToCart(product);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={product.name}
      maxWidth="xl"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-1 items-start">
        {/* Left Column: Image & Gallery */}
        <div className="md:col-span-5 space-y-3">
          <div className="aspect-[4/3] rounded overflow-hidden bg-offwhite border border-hairline relative">
            {currentImage ? (
              <img
                src={currentImage}
                alt={product.name}
                className="w-full h-full object-cover transition-all duration-300"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-offwhite text-forest/40 p-4">
                <Package className="w-12 h-12 mb-2" />
                <span className="text-[12px] font-medium text-ink-secondary">{product.name}</span>
              </div>
            )}
            <div className="absolute top-3 left-3">
              <Badge status={product.availability} />
            </div>
          </div>

          {/* Gallery Thumbnails */}
          {product.gallery && product.gallery.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {product.gallery.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImage(img)}
                  className={`w-16 h-12 rounded overflow-hidden border shrink-0 transition-all ${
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
          <div className="p-3 bg-offwhite border border-hairline rounded text-[12px] space-y-1">
            <div className="flex items-center gap-1.5 text-forest font-semibold">
              <MapPin className="w-3.5 h-3.5" />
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
                {product.category}
              </span>
              <span className="text-[12px] text-ink-secondary font-medium">
                {product.packagingType}
              </span>
            </div>

            <h3 className="font-heading font-semibold text-[22px] sm:text-[24px] text-ink leading-tight">
              {product.name}
            </h3>

            <p className="text-[13.5px] text-ink-secondary mt-2.5 leading-relaxed">
              {product.fullDesc || product.shortDesc}
            </p>
          </div>

          {/* Specifications Table */}
          <div className="border border-hairline rounded overflow-hidden text-[12.5px] bg-white divide-y divide-hairline">
            <div className="px-3.5 py-2 flex justify-between bg-offwhite/50">
              <span className="text-ink-secondary font-medium">Processing Method:</span>
              <span className="text-ink font-semibold text-right max-w-[240px] truncate">
                {product.processingType}
              </span>
            </div>
            <div className="px-3.5 py-2 flex justify-between">
              <span className="text-ink-secondary font-medium">Export Packaging:</span>
              <span className="text-ink font-semibold text-right max-w-[240px] truncate">
                {product.packaging}
              </span>
            </div>
            <div className="px-3.5 py-2 flex justify-between bg-offwhite/50">
              <span className="text-ink-secondary font-medium">Minimum Order (MOQ):</span>
              <span className="text-ink font-semibold text-right">
                {product.moq}
              </span>
            </div>
            <div className="px-3.5 py-2 flex justify-between">
              <span className="text-ink-secondary font-medium">Storage Standard:</span>
              <span className="text-ink font-semibold text-right max-w-[240px] truncate">
                {product.storage}
              </span>
            </div>
            <div className="px-3.5 py-2 flex justify-between bg-offwhite/50">
              <span className="text-ink-secondary font-medium">Shelf Life:</span>
              <span className="text-ink font-semibold text-right">
                {product.shelfLife}
              </span>
            </div>
            <div className="px-3.5 py-2 flex justify-between">
              <span className="text-ink-secondary font-medium">Commercial Terms:</span>
              <span className="text-forest font-semibold text-right">
                {product.priceMode}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex flex-wrap items-center gap-3">
            {isBuyerPortal ? (
              <>
                <button
                  type="button"
                  onClick={handleAdd}
                  className="flex-1 bg-forest hover:bg-forest-dark text-white text-[13px] font-medium py-2.5 px-4 rounded transition-colors inline-flex items-center justify-center gap-2 shadow-xs"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>Add to Order Cart</span>
                </button>
                <Link
                  href="/portal/checkout"
                  onClick={onClose}
                  className="text-center py-2.5 px-4 rounded border border-hairline text-ink text-[13px] font-medium hover:border-forest hover:bg-offwhite transition-colors"
                >
                  Go to Checkout
                </Link>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleInquire}
                  className="flex-1 bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium py-2.5 px-4 rounded transition-all inline-flex items-center justify-center gap-2 shadow-xs hover:shadow-sm cursor-pointer active:scale-[0.99]"
                >
                  <Send className="w-4 h-4" />
                  <span>Request Official Quotation</span>
                </button>
                <Link
                  href="/login"
                  className="text-center py-2.5 px-4 rounded border border-hairline text-ink text-[13px] font-medium hover:border-forest hover:bg-offwhite transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ShoppingCart className="w-3.5 h-3.5 text-forest" />
                  <span>Buyer Portal</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}