'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { useToast } from '@/components/ui/Toast';
import { PricingUnit, Product, ProductAvailability } from '@/types';
import { formatMoney } from '@/lib/pricing';
import { ArrowLeft, Save, Trash2, AlertTriangle, Loader2 } from 'lucide-react';
import { ImageUpload } from '@/components/ui/ImageUpload';
import { Modal } from '@/components/ui/Modal';

export interface ProductFormProps {
  product?: Product;
}

export function ProductForm({ product }: ProductFormProps) {
  const router = useRouter();
  const { saveProduct, deleteProduct } = usePlatformStore();
  const { showToast } = useToast();

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState(product?.name || '');
  const [category, setCategory] = useState(product?.category || 'Frozen Produce');
  const [shortDesc, setShortDesc] = useState(product?.shortDesc || '');
  const [fullDesc, setFullDesc] = useState(product?.fullDesc || '');
  const [image, setImage] = useState(product?.image || '');
  const [processingType, setProcessingType] = useState(product?.processingType || 'Peeled & Cut');
  const [packaging, setPackaging] = useState(product?.packaging || 'Export Cartons (10kg)');
  const [packagingType, setPackagingType] = useState<Product['packagingType']>(
    product?.packagingType || 'Bulk Cartons'
  );
  const [shelfLife, setShelfLife] = useState(product?.shelfLife || '24 Months at -18°C');
  const [moq, setMoq] = useState(product?.moq || 'Confirmed per Order');
  const [availability, setAvailability] = useState<ProductAvailability>(
    product?.availability || 'In Stock'
  );
  const [storage, setStorage] = useState(
    product?.storage || 'Frozen storage throughout cold-chain handling.'
  );
  const [hsCode, setHsCode] = useState(product?.hsCode || '');
  const [priceMode, setPriceMode] = useState(
    product?.priceMode ||
      (product?.priceGhs || product?.priceUsd ? 'Calculated' : 'Request a Quote')
  );
  const [pricingUnit, setPricingUnit] = useState<PricingUnit>(product?.pricingUnit || 'kg');
  const [weightPerCarton, setWeightPerCarton] = useState<string>(
    String(product?.weightPerCarton ?? 10)
  );
  const [priceGhs, setPriceGhs] = useState<string>(
    product?.priceGhs ? String(product.priceGhs) : ''
  );
  const [priceUsd, setPriceUsd] = useState<string>(
    product?.priceUsd ? String(product.priceUsd) : ''
  );
  const [wholesaleMinCartons, setWholesaleMinCartons] = useState<string>(
    product?.wholesaleMinCartons ? String(product.wholesaleMinCartons) : ''
  );
  const [wholesalePriceGhs, setWholesalePriceGhs] = useState<string>(
    product?.wholesalePriceGhs ? String(product.wholesalePriceGhs) : ''
  );
  const [wholesalePriceUsd, setWholesalePriceUsd] = useState<string>(
    product?.wholesalePriceUsd ? String(product.wholesalePriceUsd) : ''
  );
  const [showPricePublic, setShowPricePublic] = useState(Boolean(product?.showPricePublic));
  const [publishedBuyer, setPublishedBuyer] = useState(product ? product.publishedBuyer : true);
  const [publishedPublic, setPublishedPublic] = useState(product ? product.publishedPublic : true);

  const isWeightUnit = pricingUnit === 'kg' || pricingUnit === 'lb';
  const parsedWeight = Math.max(0.1, Number(weightPerCarton) || 10);
  const parsedGhs = Number(priceGhs) > 0 ? Number(priceGhs) : null;
  const parsedUsd = Number(priceUsd) > 0 ? Number(priceUsd) : null;
  const previewGhsCarton = parsedGhs ? parsedGhs * (isWeightUnit ? parsedWeight : 1) : null;
  const previewUsdCarton = parsedUsd ? parsedUsd * (isWeightUnit ? parsedWeight : 1) : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !shortDesc.trim()) {
      showToast('Please fill in required fields.', 'error');
      return;
    }

    const isCalculated = priceMode === 'Calculated';
    const nextPriceGhs = isCalculated && Number(priceGhs) > 0 ? Number(priceGhs) : null;
    const nextPriceUsd = isCalculated && Number(priceUsd) > 0 ? Number(priceUsd) : null;
    if (isCalculated && !nextPriceGhs && !nextPriceUsd) {
      showToast(
        'Enter at least one GHS or USD unit rate for Calculated Price mode, or switch to Quote on Proforma.',
        'error'
      );
      return;
    }
    const nextWholesaleMin =
      isCalculated && Number(wholesaleMinCartons) > 0
        ? Math.floor(Number(wholesaleMinCartons))
        : null;
    const nextWholesaleGhs =
      isCalculated && Number(wholesalePriceGhs) > 0 ? Number(wholesalePriceGhs) : null;
    const nextWholesaleUsd =
      isCalculated && Number(wholesalePriceUsd) > 0 ? Number(wholesalePriceUsd) : null;

    setSaving(true);
    try {
      await saveProduct({
        ...(product ? { id: product.id } : {}),
        name: name.trim(),
        category: category.trim(),
        shortDesc: shortDesc.trim(),
        fullDesc: fullDesc.trim(),
        image: image.trim(),
        processingType: processingType.trim(),
        packaging: packaging.trim(),
        packagingType,
        shelfLife: shelfLife.trim(),
        moq: moq.trim(),
        availability,
        storage: storage.trim(),
        hsCode: hsCode.trim(),
        priceMode: isCalculated && (nextPriceGhs || nextPriceUsd) ? 'Calculated' : 'Request a Quote',
        pricingUnit,
        weightPerCarton: isWeightUnit ? parsedWeight : 1,
        priceGhs: nextPriceGhs,
        priceUsd: nextPriceUsd,
        wholesaleMinCartons: nextWholesaleMin,
        wholesalePriceGhs: nextWholesaleGhs,
        wholesalePriceUsd: nextWholesaleUsd,
        showPricePublic: isCalculated ? showPricePublic : false,
        publishedBuyer,
        publishedPublic,
      });

      showToast(product ? 'Product specifications updated.' : 'New product published.');
      router.push('/admin/products');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save product.';
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!product?.id) return;
    setDeleting(true);
    try {
      await deleteProduct(product.id);
      showToast(`Product "${product.name}" has been removed from catalog.`);
      router.push('/admin/products');
    } catch (err: any) {
      showToast(err.message || 'Failed to delete product', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-[860px] space-y-6">
      <Link
        href="/admin/products"
        className="inline-flex items-center gap-1.5 text-[13px] text-forest font-medium hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Product Catalog</span>
      </Link>

      {/* 1. Basic Information */}
      <div className="bg-white border border-hairline rounded p-6 space-y-4">
        <h3 className="font-heading font-semibold text-[16px] text-ink">
          1. Basic Produce Information
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              Produce Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Blanched Yam Cubes"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              Produce Category
            </label>
            <input
              type="text"
              placeholder="e.g. Frozen Produce"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="input-field"
            />
          </div>
        </div>

        <div>
          <label className="block text-[12.5px] font-medium text-ink mb-1">
            Short Description *
          </label>
          <input
            type="text"
            required
            placeholder="Brief summary for catalog cards"
            value={shortDesc}
            onChange={(e) => setShortDesc(e.target.value)}
            className="input-field"
          />
        </div>

        <div>
          <label className="block text-[12.5px] font-medium text-ink mb-1">
            Full Commercial Description
          </label>
          <textarea
            rows={3}
            placeholder="Detailed description of sourcing, blanching parameters, and market suitability..."
            value={fullDesc}
            onChange={(e) => setFullDesc(e.target.value)}
            className="input-field"
          />
        </div>
      </div>

      {/* 2. Produce Photography & S3 Storage */}
      <div className="bg-white border border-hairline rounded p-6 space-y-3">
        <div>
          <h3 className="font-heading font-semibold text-[16px] text-ink">
            2. Produce Photography &amp; Export Presentation
          </h3>
          <p className="text-[12px] text-ink-secondary mt-0.5">
            Upload actual produce photograph from your device. Files are uploaded directly to the S3 bucket.
          </p>
        </div>

        <ImageUpload
          value={image}
          onChange={(url) => setImage(url)}
          label="Primary Export Catalog Photograph"
        />
      </div>

      {/* 3. Processing & Commercial Specs */}
      <div className="bg-white border border-hairline rounded p-6 space-y-4">
        <h3 className="font-heading font-semibold text-[16px] text-ink">
          3. Processing &amp; Commercial Specifications
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              Processing Method
            </label>
            <input
              type="text"
              placeholder="e.g. Peeled, Cut & Blanched"
              value={processingType}
              onChange={(e) => setProcessingType(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              Packaging Format
            </label>
            <input
              type="text"
              placeholder="e.g. Export Cartons (10kg)"
              value={packaging}
              onChange={(e) => setPackaging(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              Packaging Type
            </label>
            <select
              value={packagingType}
              onChange={(e) => setPackagingType(e.target.value as Product['packagingType'])}
              className="input-field"
            >
              <option value="Bulk Cartons">Bulk Cartons</option>
              <option value="Vacuum Packs">Vacuum Packs</option>
              <option value="Retail Pouches">Retail Pouches</option>
              <option value="Food Service Bags">Food Service Bags</option>
              <option value="Custom Packaging">Custom Packaging</option>
            </select>
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              Shelf Life
            </label>
            <input
              type="text"
              placeholder="e.g. 24 Months at -18°C"
              value={shelfLife}
              onChange={(e) => setShelfLife(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              Minimum Order Quantity (MOQ)
            </label>
            <input
              type="text"
              placeholder="e.g. 500 Cartons / 1x 20ft Reefer"
              value={moq}
              onChange={(e) => setMoq(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              Availability Status
            </label>
            <select
              value={availability}
              onChange={(e) => setAvailability(e.target.value as ProductAvailability)}
              className="input-field"
            >
              <option value="In Stock">In Stock</option>
              <option value="Seasonal">Seasonal</option>
              <option value="Out of Stock">Out of Stock</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              Storage &amp; Cold-Chain Requirements
            </label>
            <input
              type="text"
              value={storage}
              onChange={(e) => setStorage(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              HS Tariff Code (Export Docs)
            </label>
            <input
              type="text"
              placeholder="e.g. 0714.30"
              value={hsCode}
              onChange={(e) => setHsCode(e.target.value)}
              className="input-field font-mono"
            />
          </div>
        </div>
      </div>

      {/* 4. Weight & Unit Pricing */}
      <div className="bg-white border border-hairline rounded p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-heading font-semibold text-[16px] text-ink">
              4. Weight &amp; Unit Pricing
            </h3>
            <p className="text-[12px] text-ink-secondary mt-0.5">
              Set rates per kg, lb, carton, or bag. Orders calculate totals automatically on the server.
            </p>
          </div>
          <div className="inline-flex rounded border border-hairline overflow-hidden text-[12.5px]">
            <button
              type="button"
              onClick={() => setPriceMode('Calculated')}
              className={`px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                priceMode === 'Calculated'
                  ? 'bg-forest text-white'
                  : 'bg-white text-ink-secondary hover:bg-offwhite'
              }`}
            >
              Calculated Price
            </button>
            <button
              type="button"
              onClick={() => setPriceMode('Request a Quote')}
              className={`px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                priceMode !== 'Calculated'
                  ? 'bg-forest text-white'
                  : 'bg-white text-ink-secondary hover:bg-offwhite'
              }`}
            >
              Quote on Proforma
            </button>
          </div>
        </div>

        {priceMode === 'Calculated' && (
          <div className="space-y-4 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Pricing Unit
                </label>
                <select
                  value={pricingUnit}
                  onChange={(e) => setPricingUnit(e.target.value as PricingUnit)}
                  className="input-field"
                >
                  <option value="kg">Per Kilogram (kg)</option>
                  <option value="lb">Per Pound (lb)</option>
                  <option value="carton">Per Carton</option>
                  <option value="bag">Per Bag</option>
                </select>
              </div>
              {isWeightUnit && (
                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    Net Weight per Carton ({pricingUnit})
                  </label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    value={weightPerCarton}
                    onChange={(e) => setWeightPerCarton(e.target.value)}
                    placeholder="e.g. 10"
                    className="input-field tabular-nums"
                  />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Ghana Domestic Rate (GHS / {pricingUnit})
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={priceGhs}
                  onChange={(e) => setPriceGhs(e.target.value)}
                  placeholder="e.g. 28.00"
                  className="input-field tabular-nums"
                />
                {previewGhsCarton !== null && (
                  <p className="text-[11.5px] text-forest font-medium mt-1 tabular-nums">
                    Carton rate: {formatMoney(previewGhsCarton, 'GHS')}
                    {isWeightUnit ? ` (${parsedWeight} ${pricingUnit})` : ''}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  International Export Rate (USD / {pricingUnit})
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={priceUsd}
                  onChange={(e) => setPriceUsd(e.target.value)}
                  placeholder="e.g. 3.40"
                  className="input-field tabular-nums"
                />
                {previewUsdCarton !== null && (
                  <p className="text-[11.5px] text-forest font-medium mt-1 tabular-nums">
                    Carton rate: {formatMoney(previewUsdCarton, 'USD')}
                    {isWeightUnit ? ` (${parsedWeight} ${pricingUnit})` : ''}
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-hairline pt-4">
              <p className="text-[12px] font-semibold text-ink uppercase tracking-wider mb-3">
                Optional Wholesale Volume Tier
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[12px] font-medium text-ink-secondary mb-1">
                    Min. Cartons for Bulk Rate
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={wholesaleMinCartons}
                    onChange={(e) => setWholesaleMinCartons(e.target.value)}
                    placeholder="e.g. 50"
                    className="input-field tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-ink-secondary mb-1">
                    Wholesale GHS / {pricingUnit}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={wholesalePriceGhs}
                    onChange={(e) => setWholesalePriceGhs(e.target.value)}
                    placeholder="e.g. 24.50"
                    className="input-field tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-ink-secondary mb-1">
                    Wholesale USD / {pricingUnit}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={wholesalePriceUsd}
                    onChange={(e) => setWholesalePriceUsd(e.target.value)}
                    placeholder="e.g. 2.95"
                    className="input-field tabular-nums"
                  />
                </div>
              </div>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded border border-hairline bg-offwhite/70 text-[13px] text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={showPricePublic}
                onChange={(e) => setShowPricePublic(e.target.checked)}
                className="accent-forest mt-0.5"
              />
              <span>
                <strong className="font-semibold">Display unit price on the public website</strong>
                <span className="block text-[12px] text-ink-secondary mt-0.5">
                  When checked, visitors on the landing page and public catalog see your GHS/USD rates. When unchecked, rates appear only inside the signed-in Buyer Portal.
                </span>
              </span>
            </label>
          </div>
        )}
      </div>

      {/* 5. Visibility Toggles & Save */}
      <div className="bg-white border border-hairline rounded p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2 text-[13.5px]">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={publishedBuyer}
              onChange={(e) => setPublishedBuyer(e.target.checked)}
              className="accent-forest"
            />
            <span>Publish to Authenticated Buyer Catalog</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={publishedPublic}
              onChange={(e) => setPublishedPublic(e.target.checked)}
              className="accent-forest"
            />
            <span>Show on Public Marketing Website</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {product && (
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="inline-flex items-center gap-1.5 text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 border border-red-200/80 px-4 py-2 rounded text-[13.5px] font-medium transition-colors cursor-pointer mr-auto"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete Product</span>
            </button>
          )}
          <Link
            href="/admin/products"
            className="border border-hairline hover:border-ink px-4 py-2 rounded text-[13.5px]"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white px-5 py-2 rounded text-[13.5px] font-medium transition-colors shadow-xs cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'Saving...' : product ? 'Save Changes' : 'Publish Product'}</span>
          </button>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {product && (
        <Modal
          isOpen={showDeleteModal}
          onClose={() => !deleting && setShowDeleteModal(false)}
          title="Delete Produce SKU"
          maxWidth="sm"
        >
          <div className="p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-heading font-semibold text-[16px] text-ink">
                  Confirm Deletion
                </h4>
                <p className="text-[13px] text-ink-muted mt-1 leading-relaxed">
                  Are you sure you want to delete <strong className="text-ink font-semibold">&ldquo;{product.name}&rdquo;</strong>? This action removes the SKU from the catalog, public website, and authenticated buyer portal.
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-hairline flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 text-[13px] font-medium border border-hairline rounded hover:bg-offwhite text-ink transition-colors disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="px-4 py-2 text-[13px] font-medium bg-red-600 hover:bg-red-700 text-white rounded transition-colors inline-flex items-center gap-1.5 shadow-xs disabled:opacity-50 cursor-pointer"
              >
                {deleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Product</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </form>
  );
}
