import React, { Suspense } from 'react';
import { ProductsCatalogClient } from '@/components/public/ProductsCatalogClient';
import { fetchPublicProductsForSEO } from '@/lib/seo';
import { transformProduct } from '@/lib/transformers';

async function ProductsCatalogLoader() {
  const rawProducts = await fetchPublicProductsForSEO();
  const initialProducts = rawProducts.map(transformProduct);
  return <ProductsCatalogClient initialProducts={initialProducts} />;
}

export default function ProductsPublicPage() {
  return (
    <Suspense fallback={<ProductsCatalogClient initialProducts={[]} />}>
      <ProductsCatalogLoader />
    </Suspense>
  );
}
