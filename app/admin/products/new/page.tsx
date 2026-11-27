'use client';

import React from 'react';
import { ProductForm } from '@/components/catalog/ProductForm';

export default function NewProductPage() {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-heading font-semibold text-[22px] text-ink">
          Add New Agricultural Produce
        </h2>
        <p className="text-[14px] text-ink-secondary">
          Configure technical specifications, packaging standards, and portal visibility.
        </p>
      </div>

      <ProductForm />
    </div>
  );
}
