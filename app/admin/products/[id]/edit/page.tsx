'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { usePlatformStore } from '@/lib/store';
import { usePageTitle } from '@/lib/usePageTitle';
import { ProductForm } from '@/components/catalog/ProductForm';
import { Product } from '@/types';
import { Loader2 } from 'lucide-react';

export default function EditProductPage() {
  const params = useParams();
  const id = params?.id as string;
  const { products } = usePlatformStore();
  const storeProduct = products.find((p) => p.id === id);

  const [fetchedProduct, setFetchedProduct] = useState<Product | null>(null);
  const [fetchDone, setFetchDone] = useState(false);

  useEffect(() => {
    if (storeProduct || !id) return;
    let active = true;
    api.products
      .get(id)
      .then((p) => {
        if (active && p?.id) setFetchedProduct(p);
      })
      .catch(() => {
        // Handled by not-found fallback
      })
      .finally(() => {
        if (active) setFetchDone(true);
      });
    return () => {
      active = false;
    };
  }, [id, storeProduct]);

  const product = storeProduct || fetchedProduct;
  const loading = !product && Boolean(id) && !fetchDone;
  usePageTitle(product ? `Edit ${product.name} — Admin` : 'Edit Produce SKU — Admin');

  if (loading) {
    return (
      <div className="bg-white border border-hairline rounded p-12 text-center">
        <Loader2 className="w-6 h-6 text-forest animate-spin mx-auto mb-3" />
        <p className="text-[14px] text-ink-secondary">Loading produce SKU...</p>
      </div>
    );
  }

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
