'use client';

import React from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { usePageTitle } from '@/lib/usePageTitle';
import { ProductForm } from '@/components/catalog/ProductForm';

export default function EditProductPage() {
  const params = useParams();
  const id = params?.id as string;
  const { products } = usePlatformStore();

  const product = products.find((p) => p.id === id);
  usePageTitle(product ? `Edit ${product.name} — Admin` : 'Edit Produce SKU — Admin');

  if (!product) {
    return (
      <div className="bg-white border border-hairline rounded p-12 text-center">
        <p className="text-[16px] font-semibold text-ink mb-2">Product Not Found</p>
        <Link href="/admin/products" className="text-forest hover:underline text-[13.5px]">
          &larr; Back to Products
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-heading font-semibold text-[22px] text-ink">
          Edit {product.name}
        </h2>
        <p className="text-[14px] text-ink-secondary">
          Update processing parameters, availability, and packaging format.
        </p>
      </div>

      <ProductForm product={product} />
    </div>
  );
}
