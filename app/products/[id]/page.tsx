import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { ProductQuoteButton } from '@/components/public/ProductQuoteButton';
import { ProductAddToCartButton } from '@/components/public/ProductAddToCartButton';
import { SpecSheetDownloadButton } from '@/components/public/SpecSheetDownloadButton';
import { Badge } from '@/components/ui/Badge';
import { SITE_NAME, SITE_URL, fetchPublicProductSEO } from '@/lib/seo';
import { resolveImageUrl } from '@/lib/transformers';
import { formatMoney } from '@/lib/pricing';
import { ArrowLeft, Package, ShieldCheck, Snowflake, Layers, Box } from 'lucide-react';

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const result = await fetchPublicProductSEO(id);

  if (result.status === 'not_found') {
    return {
      title: 'Product Not Found',
      robots: { index: false, follow: false },
    };
  }

  if (result.status === 'transient_error') {
    return {
      title: 'Product Specifications',
      alternates: {
        canonical: `/products/${encodeURIComponent(id)}`,
      },
    };
  }

  const product = result.product;

  const description =
    product.short_desc ||
    product.full_desc?.slice(0, 155) ||
    `${product.name} (${product.category}) — processed and supplied by NYULI Foods for Ghana domestic wholesale and international export.`;

  const resolvedImg = resolveImageUrl(product.image);

  return {
    title: `${product.name} — ${product.category}`,
    description,
    alternates: {
      canonical: `/products/${encodeURIComponent(product.id)}`,
    },
    openGraph: {
      title: `${product.name} | ${SITE_NAME}`,
      description,
      url: `/products/${encodeURIComponent(product.id)}`,
      type: 'website',
      ...(resolvedImg ? { images: [{ url: resolvedImg, alt: product.name }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: `${product.name} | ${SITE_NAME}`,
      description,
      ...(resolvedImg ? { images: [resolvedImg] } : {}),
    },
  };
}

async function ProductDetailContent({ id }: { id: string }) {
  const result = await fetchPublicProductSEO(id);

  if (result.status === 'not_found') {
    notFound();
  }

  if (result.status === 'transient_error') {
    throw new Error('NYULI product catalog service is temporarily waking up. Please refresh shortly.');
  }

  const product = result.product;

  const primaryImage = resolveImageUrl(product.image);
  const availabilityUrl =
    product.availability === 'Out of Stock'
      ? 'https://schema.org/OutOfStock'
      : 'https://schema.org/InStock';

  const isQuoteOnly = (product.price_mode || '').trim().toLowerCase() === 'request a quote';
  const publicOfferPrice = !isQuoteOnly
    ? product.price_usd && product.price_usd > 0
      ? { price: product.price_usd.toFixed(2), priceCurrency: 'USD' }
      : product.price_ghs && product.price_ghs > 0
        ? { price: product.price_ghs.toFixed(2), priceCurrency: 'GHS' }
        : {}
    : {};

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.full_desc || product.short_desc || product.name,
    category: product.category,
    sku: product.id,
    ...(primaryImage ? { image: [primaryImage] } : {}),
    brand: {
      '@type': 'Brand',
      name: SITE_NAME,
    },
    offers: {
      '@type': 'Offer',
      url: `${SITE_URL}/products/${encodeURIComponent(product.id)}`,
      availability: availabilityUrl,
      ...publicOfferPrice,
      seller: {
        '@type': 'Organization',
        name: SITE_NAME,
      },
    },
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Products', item: `${SITE_URL}/products` },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.name,
        item: `${SITE_URL}/products/${encodeURIComponent(product.id)}`,
      },
    ],
  };

  const pricingUnit = product.pricing_unit || 'kg';
  const publicPriceParts: string[] = [];
  const wholesalePriceParts: string[] = [];
  if (!isQuoteOnly) {
    if (typeof product.price_ghs === 'number' && product.price_ghs > 0) {
      publicPriceParts.push(`${formatMoney(product.price_ghs, 'GHS')} / ${pricingUnit}`);
    }
    if (typeof product.price_usd === 'number' && product.price_usd > 0) {
      publicPriceParts.push(`${formatMoney(product.price_usd, 'USD')} / ${pricingUnit}`);
    }
    if (typeof product.wholesale_min_cartons === 'number' && product.wholesale_min_cartons > 0) {
      if (typeof product.wholesale_price_ghs === 'number' && product.wholesale_price_ghs > 0) {
        wholesalePriceParts.push(
          `${formatMoney(product.wholesale_price_ghs, 'GHS')}/${pricingUnit} (${product.wholesale_min_cartons}+ cartons)`
        );
      }
      if (typeof product.wholesale_price_usd === 'number' && product.wholesale_price_usd > 0) {
        wholesalePriceParts.push(
          `${formatMoney(product.wholesale_price_usd, 'USD')}/${pricingUnit} (${product.wholesale_min_cartons}+ cartons)`
        );
      }
    }
  }
  const pricingDisplayValue =
    publicPriceParts.length > 0
      ? publicPriceParts.join(' · ') +
        (wholesalePriceParts.length > 0 ? ` — Bulk: ${wholesalePriceParts.join(' · ')}` : '')
      : product.price_mode || 'Request a Quote';

  const specRows = [
    { label: 'Category', value: product.category || 'Agricultural Produce', icon: Layers },
    { label: 'Processing', value: product.processing_type || 'Origin Processed', icon: ShieldCheck },
    { label: 'Packaging', value: product.packaging || 'Export Cartons', icon: Box },
    { label: 'Packaging Format', value: product.packaging_type || 'Bulk Cartons', icon: Package },
    { label: 'Minimum Order (MOQ)', value: product.moq || 'Confirmed per order', icon: Package },
    { label: 'Storage Requirement', value: product.storage || 'Temperature controlled', icon: Snowflake },
    { label: 'Shelf Life', value: product.shelf_life || 'Per specification', icon: ShieldCheck },
    { label: 'Commercial Pricing', value: pricingDisplayValue, icon: Box },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\\u003c'),
        }}
      />

      <main className="flex-1 bg-offwhite pt-24 sm:pt-28">
        <div className="max-w-[1160px] mx-auto px-5 sm:px-8 py-10 lg:py-14 space-y-8">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px] text-ink-secondary">
            <Link href="/products" className="inline-flex items-center gap-1.5 text-forest font-medium hover:underline">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Products</span>
            </Link>
            <span>/</span>
            <span className="truncate text-ink">{product.name}</span>
          </nav>

          {/* Product Overview Card */}
          <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-5 bg-offwhite min-h-[280px] sm:min-h-[360px] relative flex items-center justify-center">
              {primaryImage ? (
                <img
                  src={primaryImage}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-forest/40 p-8">
                  <Package className="w-12 h-12 mb-2" />
                  <span className="text-[13px] text-ink-secondary">{product.name}</span>
                </div>
              )}
              <div className="absolute top-4 left-4">
                <Badge status={product.availability || 'In Stock'} />
              </div>
            </div>

            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <span className="inline-block text-[11px] font-bold uppercase tracking-[0.12em] text-forest bg-sage px-2.5 py-0.5 rounded">
                  {product.category}
                </span>
                <h1 className="font-heading font-semibold text-[26px] sm:text-[32px] text-ink leading-tight">
                  {product.name}
                </h1>
                {product.short_desc && (
                  <p className="text-[15px] text-ink-secondary leading-relaxed">
                    {product.short_desc}
                  </p>
                )}
                {product.full_desc && product.full_desc !== product.short_desc && (
                  <p className="text-[14px] text-ink-muted leading-relaxed pt-1">
                    {product.full_desc}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <ProductAddToCartButton
                  productId={product.id}
                  productName={product.name}
                  packaging={product.packaging}
                  availability={product.availability}
                />
                <ProductQuoteButton productName={product.name} />
                <SpecSheetDownloadButton productId={product.id} productName={product.name} />
              </div>
            </div>
          </div>

          {/* Technical Specifications Grid */}
          <section className="bg-white border border-hairline rounded p-6 sm:p-8 shadow-2xs">
            <h2 className="font-heading font-semibold text-[18px] text-ink mb-5 pb-3 border-b border-hairline">
              Product Specifications
            </h2>
            <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {specRows.map((row) => (
                <div
                  key={row.label}
                  className="p-4 rounded bg-offwhite border border-hairline/80 space-y-1"
                >
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    {row.label}
                  </dt>
                  <dd className="text-[13.5px] font-semibold text-ink leading-snug">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </main>
    </>
  );
}

async function ProductDetailLoader({ params }: PageProps) {
  const { id } = await params;
  return <ProductDetailContent id={id} />;
}

export default function PublicProductDetailPage(props: PageProps) {
  return (
    <div className="min-h-screen flex flex-col bg-offwhite text-ink">
      <PublicHeader />
      <Suspense
        fallback={
          <main className="flex-1 max-w-[1160px] w-full mx-auto px-5 sm:px-8 py-14">
            <div className="bg-white border border-hairline rounded p-12 text-center text-[14px] text-ink-secondary">
              Loading product specifications...
            </div>
          </main>
        }
      >
        <ProductDetailLoader {...props} />
      </Suspense>
      <PublicFooter />
    </div>
  );
}
