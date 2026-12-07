'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { usePlatformStore } from '@/lib/store';
import { getBuyerCapabilities } from '@/lib/buyer-capabilities';
import { formatProductRateSummary } from '@/lib/pricing';
import { isProductOutOfStock } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { usePageTitle } from '@/lib/usePageTitle';
import { Product } from '@/types';
import { ArrowLeft, Check, ShoppingCart, Send, Package, Loader2 } from 'lucide-react';

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const { products, buyers, user, addToCartWithQty } = usePlatformStore();
  const { showToast } = useToast();

  const currentBuyer = buyers.find(
    (b) => (user.buyerId && b.id === user.buyerId) || (user.email && b.email === user.email)
  );
  const caps = getBuyerCapabilities(currentBuyer);

  const storeProduct = products.find((p) => p.id === id);
  const [fetchedProduct, setFetchedProduct] = useState<Product | null>(null);
  const [loadingProduct, setLoadingProduct] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    if (!storeProduct) {
      setLoadingProduct(true);
    }
    api.products
      .get(id)
      .then((p) => {
        if (active && p?.id) {
          setFetchedProduct(p);
          usePlatformStore.setState((state) => ({
            products: state.products.some((item) => item.id === p.id)
              ? state.products.map((item) => (item.id === p.id ? p : item))
              : [p, ...state.products],
          }));
        }
      })
      .catch(() => {
        // Product not found
      })
      .finally(() => {
        if (active) setLoadingProduct(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const product = fetchedProduct?.id === id ? fetchedProduct : storeProduct;
  usePageTitle(product ? `${product.name} — Wholesale Catalog` : 'Produce Details');

  const [selectedImgState, setSelectedImgState] = useState<{
    productId: string;
    url: string;
  }>({ productId: id || '', url: product?.image || '' });
  const selectedImg =
    selectedImgState.productId === (product?.id || id)
      ? selectedImgState.url
      : product?.image || '';
  const setSelectedImg = (url: string) =>
    setSelectedImgState({ productId: product?.id || id || '', url });
  const [isQuoteOpen, setIsQuoteOpen] = useState(false);
  const [quoteQty, setQuoteQty] = useState('');
  const [quoteDestination, setQuoteDestination] = useState(
    currentBuyer?.port || (caps.isDomestic ? 'Kumasi / Accra, Ghana' : '')
  );
  const [quoteNotes, setQuoteNotes] = useState('');
  const [submittingQuote, setSubmittingQuote] = useState(false);

  if (loadingProduct && !product) {
    return (
      <div className="bg-white border border-hairline rounded p-12 text-center">
        <Loader2 className="w-7 h-7 text-forest animate-spin mx-auto mb-3" />
        <p className="text-[14.5px] font-medium text-ink">Loading produce specifications...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="bg-white border border-hairline rounded p-12 text-center">
        <p className="text-[16px] font-semibold text-ink mb-2">Product Not Found</p>
        <Link href="/portal/catalog" className="text-forest hover:underline text-[13.5px]">
          &larr; Return to Catalog
        </Link>
      </div>
    );
  }

  const related = products.filter((p) => p.id !== product.id && p.publishedBuyer);

  const handleAddToCart = () => {
    addToCartWithQty(product.id, caps.defaultCartonQty, product.packaging);
    showToast(
      `${product.name} (${caps.defaultCartonQty} Carton${caps.defaultCartonQty === 1 ? '' : 's'}) added to order cart.`
    );
  };

  const handleQuoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingQuote) return;
    setSubmittingQuote(true);
    try {
      const destinationNote = quoteDestination.trim()
        ? `Destination: ${quoteDestination.trim()}`
        : '';
      const combinedMessage = [destinationNote, quoteNotes.trim()].filter(Boolean).join(' | ');
      await api.inquiries.create({
        name: currentBuyer?.contact || user.name || 'Portal Buyer',
        email: currentBuyer?.email || user.email || '',
        company: currentBuyer?.company || user.company || 'Individual',
        country: currentBuyer?.country || (caps.isDomestic ? 'Ghana' : 'International'),
        product: product.name,
        quantity: quoteQty.trim() || String(caps.defaultCartonQty),
        unit: product.packaging || 'Cartons',
        incoterm: caps.isDomestic ? 'Cold-Chain Road Delivery' : 'FOB Port of Tema',
        message: combinedMessage,
      });
      setIsQuoteOpen(false);
      showToast(`Quotation request for ${product.name} (${quoteQty || 'Per Spec'}) submitted to Trade Desk.`);
      setQuoteQty('');
      setQuoteNotes('');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to submit quotation request.';
      showToast(msg, 'error');
    } finally {
      setSubmittingQuote(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        href="/portal/catalog"
        className="inline-flex items-center gap-1.5 text-[13px] text-forest font-medium hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Product Catalog</span>
      </Link>

      {/* Main Product Card */}
      <div className="bg-white border border-hairline rounded p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Gallery */}
        <div className="lg:col-span-5 space-y-3">
          <div className="aspect-[4/3] bg-offwhite rounded overflow-hidden border border-hairline">
            {(selectedImg || product.image) ? (
              <img
                src={selectedImg || product.image}
                alt={product.name}
                className="w-full h-full object-cover transition-all duration-300"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-offwhite text-forest/40 p-4">
                <Package className="w-12 h-12 mb-2" />
                <span className="text-[12px] font-medium text-ink-secondary">{product.name}</span>
              </div>
            )}
          </div>
          {product.gallery && product.gallery.length > 1 && (
            <div className="flex gap-2.5">
              {product.gallery.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedImg(img)}
                  className={`w-20 h-14 rounded overflow-hidden border transition-all ${
                    (selectedImg || product.image) === img
                      ? 'border-forest ring-2 ring-forest/20'
                      : 'border-hairline hover:border-forest'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Commercial Info */}
        <div className="lg:col-span-7 flex flex-col justify-between h-full">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <span className="text-[11.5px] font-semibold uppercase tracking-wider text-forest">
                {product.category}
              </span>
              <Badge status={product.availability} />
            </div>
            <h2 className="font-heading font-semibold text-[26px] text-ink mb-3">
              {product.name}
            </h2>
            <p className="text-[14.5px] text-ink-secondary leading-relaxed mb-6">
              {product.fullDesc}
            </p>

            {/* Specification Matrix */}
            <dl className="divide-y divide-hairline border-y border-hairline text-[13.5px] mb-6">
              <div className="py-2.5 grid grid-cols-3">
                <dt className="text-ink-secondary">Packaging Format</dt>
                <dd className="col-span-2 font-medium text-ink">{product.packaging}</dd>
              </div>
              <div className="py-2.5 grid grid-cols-3">
                <dt className="text-ink-secondary">Minimum Order Qty</dt>
                <dd className="col-span-2 font-medium text-ink">{product.moq}</dd>
              </div>
              <div className="py-2.5 grid grid-cols-3">
                <dt className="text-ink-secondary">Processing Method</dt>
                <dd className="col-span-2 font-medium text-ink">{product.processingType}</dd>
              </div>
              <div className="py-2.5 grid grid-cols-3">
                <dt className="text-ink-secondary">Storage Standard</dt>
                <dd className="col-span-2 text-ink">{product.storage}</dd>
              </div>
              <div className="py-2.5 grid grid-cols-3">
                <dt className="text-ink-secondary">Shelf Life</dt>
                <dd className="col-span-2 text-ink">{product.shelfLife}</dd>
              </div>
              <div className="py-2.5 grid grid-cols-3">
                <dt className="text-ink-secondary">
                  {caps.canAccessWholesalePricing ? 'Pricing & Bulk Tier' : 'Retail Pricing'}
                </dt>
                <dd className="col-span-2 text-forest font-semibold tabular-nums">
                  {(() => {
                    const rate = formatProductRateSummary(
                      product,
                      caps.currency,
                      caps.canAccessWholesalePricing
                    );
                    if (!rate.unitRateLabel) return product.priceMode || 'Request a Quote';
                    return (
                      <div>
                        <span>{rate.unitRateLabel}</span>
                        {rate.cartonRateLabel && (
                          <span className="block text-[12px] font-normal text-ink-secondary">
                            {rate.cartonRateLabel}
                          </span>
                        )}
                        {caps.canAccessWholesalePricing && rate.wholesaleLabel && (
                          <span className="block text-[12px] font-medium text-forest mt-0.5">
                            Wholesale: {rate.wholesaleLabel}
                          </span>
                        )}
                        {!caps.canAccessWholesalePricing && (
                          <Link
                            href="/portal/settings#upgrade"
                            className="inline-block text-[12px] font-medium text-forest hover:underline mt-1"
                          >
                            Upgrade to a Company Account for Wholesale Rates &rarr;
                          </Link>
                        )}
                      </div>
                    );
                  })()}
                </dd>
              </div>
            </dl>
          </div>

          {/* Action CTAs */}
          {isProductOutOfStock(product) ? (
            <div className="bg-offwhite border border-hairline rounded p-4 text-[13.5px] text-ink-secondary flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span>This product is currently out of stock for immediate shipment. Register your seasonal interest.</span>
              <button
                type="button"
                onClick={() => setIsQuoteOpen(true)}
                className="bg-forest text-white text-[13px] font-medium px-4 py-2 rounded shrink-0"
              >
                Register Interest
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleAddToCart}
                className="inline-flex items-center gap-2 bg-forest hover:bg-forest-dark text-white text-[14px] font-medium px-6 py-2.5 rounded transition-colors cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Add to Order Cart</span>
              </button>
              {caps.canAccessWholesalePricing ? (
                <button
                  type="button"
                  onClick={() => setIsQuoteOpen(true)}
                  className="inline-flex items-center gap-2 border border-forest text-forest hover:bg-sage/40 text-[14px] font-medium px-6 py-2.5 rounded transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Request Quotation</span>
                </button>
              ) : (
                <Link
                  href="/portal/settings#upgrade"
                  className="inline-flex items-center gap-2 border border-forest text-forest hover:bg-sage/40 text-[14px] font-medium px-5 py-2.5 rounded transition-colors"
                >
                  <span>Upgrade to Company for Wholesale Rates</span>
                </Link>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Specification & Cold Chain Protocol Blocks (4-Tier Aware) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-hairline rounded p-6">
          <h3 className="font-heading font-semibold text-[15.5px] text-ink mb-2">
            Storage &amp; Cold-Chain Protocols
          </h3>
          <p className="text-[13.5px] text-ink-secondary leading-relaxed">
            {product.storage}{' '}
            {caps.isDomestic
              ? 'Continuous cold-chain temperature monitoring is maintained from our Kumasi packhouse through refrigerated road delivery across Ghana.'
              : caps.isIndividual
              ? 'Insulated cold-chain packaging and express air-freight handling maintain freshness from our Kumasi packhouse to your destination.'
              : 'Continuous reefer monitoring maintained from blast freezing at the processing plant through to container stuffing at the Port of Tema.'}
          </p>
        </div>
        <div className="bg-white border border-hairline rounded p-6">
          <h3 className="font-heading font-semibold text-[15.5px] text-ink mb-2">
            {caps.isDomestic
              ? 'Invoices & Delivery Documentation'
              : caps.isIndividual
              ? 'Order Receipt & Air-Parcel Dispatch'
              : 'Export Documentation & Compliance'}
          </h3>
          <p className="text-[13.5px] text-ink-secondary leading-relaxed">
            {caps.isDomestic
              ? 'Every domestic order includes an itemized Ghana invoice, packing list, and delivery receipt available directly in your Buyer Portal.'
              : caps.isIndividual
              ? 'Every air-parcel order includes an itemized order invoice, packing list, and air waybill tracking reference in your portal.'
              : 'Every export consignment is accompanied by a Commercial Invoice, Packing List, Phytosanitary Certificate issued by Ghana PPRSD, and Ocean Bill of Lading.'}
          </p>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <div>
          <h3 className="font-heading font-semibold text-[16px] text-ink mb-3">
            Related Ghanaian Agricultural Produce
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {related.map((rp) => (
              <Link
                key={rp.id}
                href={`/portal/catalog/${rp.id}`}
                className="bg-white border border-hairline hover:border-forest rounded p-4 flex items-center gap-4 transition-colors group"
              >
                {rp.image ? (
                  <img
                    src={rp.image}
                    alt={rp.name}
                    className="w-16 h-16 rounded object-cover shrink-0 border border-hairline"
                  />
                ) : (
                  <div className="w-16 h-16 rounded bg-offwhite shrink-0 border border-hairline flex items-center justify-center text-ink-secondary">
                    <Package className="w-6 h-6 opacity-50" />
                  </div>
                )}
                <div>
                  <p className="font-heading font-semibold text-[14.5px] text-ink group-hover:text-forest">
                    {rp.name}
                  </p>
                  <p className="text-[12.5px] text-ink-secondary">{rp.packaging}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Request Quotation Modal */}
      <Modal
        isOpen={isQuoteOpen}
        onClose={() => setIsQuoteOpen(false)}
        title={`Request Quotation — ${product.name}`}
      >
        <form onSubmit={handleQuoteSubmit} className="space-y-4">
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">Produce</label>
            <input type="text" readOnly value={product.name} className="input-field bg-offwhite" />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              Estimated Volume / Cartons *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. 500 Cartons or 1x 20ft Reefer FCL"
              value={quoteQty}
              onChange={(e) => setQuoteQty(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              {caps.isDomestic ? 'Delivery City / Region *' : 'Destination Port / City *'}
            </label>
            <input
              type="text"
              required
              value={quoteDestination}
              onChange={(e) => setQuoteDestination(e.target.value)}
              placeholder={caps.isDomestic ? 'e.g. Accra, Greater Accra' : 'e.g. Rotterdam, Netherlands'}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              Packaging &amp; Blanching Notes
            </label>
            <textarea
              rows={3}
              placeholder="Cut dimensions (e.g. 12mm), private label carton specs, delivery target..."
              value={quoteNotes}
              onChange={(e) => setQuoteNotes(e.target.value)}
              className="input-field"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setIsQuoteOpen(false)}
              className="border border-hairline px-4 py-2 rounded text-[13.5px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-forest hover:bg-forest-dark text-white px-5 py-2 rounded text-[13.5px] font-medium"
            >
              Submit Quotation Request
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
