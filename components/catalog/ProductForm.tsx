'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { useToast } from '@/components/ui/Toast';
import { Product, ProductAvailability } from '@/types';
import { ArrowLeft, Save } from 'lucide-react';
import { ImageUpload } from '@/components/ui/ImageUpload';

export interface ProductFormProps {
  product?: Product;
}

export function ProductForm({ product }: ProductFormProps) {
  const router = useRouter();
  const { saveProduct } = usePlatformStore();
  const { showToast } = useToast();

  const [name, setName] = useState(product?.name || '');
  const [category, setCategory] = useState(product?.category || 'Frozen Produce');
  const [shortDesc, setShortDesc] = useState(product?.shortDesc || '');
  const [fullDesc, setFullDesc] = useState(product?.fullDesc || '');
  const [image, setImage] = useState(product?.image || '');
  const [processingType, setProcessingType] = useState(product?.processingType || 'Peeled & Cut');
  const [packaging, setPackaging] = useState(product?.packaging || 'Export Cartons (10kg)');
  const [moq, setMoq] = useState(product?.moq || 'Confirmed per Order');
  const [availability, setAvailability] = useState<ProductAvailability>(
    product?.availability || 'In Stock'
  );
  const [storage, setStorage] = useState(
    product?.storage || 'Frozen storage throughout cold-chain handling.'
  );
  const [publishedBuyer, setPublishedBuyer] = useState(product ? product.publishedBuyer : true);
  const [publishedPublic, setPublishedPublic] = useState(product ? product.publishedPublic : true);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !shortDesc.trim()) {
      showToast('Please fill in required fields.', 'error');
      return;
    }

    saveProduct({
      ...(product ? { id: product.id } : {}),
      name: name.trim(),
      category: category.trim(),
      shortDesc: shortDesc.trim(),
      fullDesc: fullDesc.trim(),
      image: image.trim(),
      processingType: processingType.trim(),
      packaging: packaging.trim(),
      moq: moq.trim(),
      availability,
      storage: storage.trim(),
      publishedBuyer,
      publishedPublic,
    });

    showToast(product ? 'Product specifications updated.' : 'New product published.');
    router.push('/admin/products');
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
      </div>

      {/* 4. Visibility Toggles & Save */}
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

        <div className="flex gap-2.5">
          <Link
            href="/admin/products"
            className="border border-hairline hover:border-ink px-4 py-2 rounded text-[13.5px]"
          >
            Cancel
          </Link>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white px-5 py-2 rounded text-[13.5px] font-medium transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>{product ? 'Save Changes' : 'Publish Product'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
