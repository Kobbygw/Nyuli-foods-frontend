'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import {
  filterDeliveryMethodsForBuyer,
  getBuyerCapabilities,
} from '@/lib/buyer-capabilities';
import { calculateCartPricing, formatMoney } from '@/lib/pricing';
import { calculateCargoLoad, isProductOutOfStock } from '@/lib/utils';
import {
  Trash2,
  Upload,
  ArrowRight,
  ShoppingCart,
  Loader2,
  MapPin,
  Globe,
  Truck,
  Smartphone,
  CreditCard,
  FileText,
  Clock,
  ShieldCheck,
  AlertCircle,
  Plane,
} from 'lucide-react';
import {
  PORTS_OF_DESTINATION,
  INCOTERMS,
  GHANA_REGIONS,
  GHANA_MAJOR_CITIES,
  DOMESTIC_DELIVERY_METHODS,
  PAYMENT_METHODS_DOMESTIC,
} from '@/lib/constants';

export default function CheckoutPage() {
  const router = useRouter();
  const {
    cart,
    products,
    updateCartQty,
    removeCartItem,
    submitOrder,
    user,
    buyers,
    deliveryMethods,
    syncFromBackend,
  } = usePlatformStore();
  const { showToast } = useToast();

  useEffect(() => {
    syncFromBackend();
  }, [syncFromBackend]);

  const currentBuyer = buyers.find(
    (b) => (user.buyerId && b.id === user.buyerId) || (user.email && b.email === user.email)
  );
  const caps = useMemo(() => getBuyerCapabilities(currentBuyer), [currentBuyer]);

  // Delivery methods strictly filtered to this buyer's market AND account type
  const eligibleMethods = useMemo(
    () => filterDeliveryMethodsForBuyer(deliveryMethods, caps),
    [deliveryMethods, caps]
  );

  const deliveryOptions = useMemo(() => {
    if (eligibleMethods.length > 0) {
      return eligibleMethods;
    }
    if (caps.isDomestic) {
      return DOMESTIC_DELIVERY_METHODS.map((name, i) => ({
        id: `fallback-dom-${i}`,
        marketType: 'domestic' as const,
        eligibleAccountTypes: 'all' as const,
        name,
        description: '',
        estimatedWindow: '24–48 Hours',
        feeStructure: '',
        isActive: true,
      }));
    }
    if (caps.isIndividual) {
      return [
        {
          id: 'fallback-air-1',
          marketType: 'international' as const,
          eligibleAccountTypes: 'all' as const,
          name: 'Air Freight Cold-Chain Express',
          description: 'Temperature-controlled air parcel delivery for personal international orders.',
          estimatedWindow: '3–6 Days Air Transit',
          feeStructure: 'Air Freight Quote Prior to Dispatch',
          isActive: true,
        },
      ];
    }
    return INCOTERMS.map((name, i) => ({
      id: `fallback-exp-${i}`,
      marketType: 'international' as const,
      eligibleAccountTypes: 'company' as const,
      name,
      description: '',
      estimatedWindow: '18–24 Days Sea Transit',
      feeStructure: 'Quote on Proforma',
      isActive: true,
    }));
  }, [eligibleMethods, caps]);

  const domesticPaymentOptions = useMemo(() => {
    if (caps.canUseCommercialTerms) {
      return PAYMENT_METHODS_DOMESTIC;
    }
    // Ghana Individuals: upfront retail methods only (no Commercial Proforma / PO terms)
    return PAYMENT_METHODS_DOMESTIC.filter((m) => !m.includes('Proforma'));
  }, [caps.canUseCommercialTerms]);

  const [company, setCompany] = useState(
    caps.isIndividual
      ? currentBuyer?.contact || user.name || ''
      : currentBuyer?.company || user.company || ''
  );
  const [contactName, setContactName] = useState(
    currentBuyer?.contact || user.name || ''
  );
  const [phone, setPhone] = useState(currentBuyer?.phone || '');

  // Domestic delivery state
  const [region, setRegion] = useState<string>(currentBuyer?.region || '');
  const [city, setCity] = useState<string>(currentBuyer?.city || '');
  const [digitalAddress, setDigitalAddress] = useState<string>(
    currentBuyer?.digitalAddress || ''
  );

  // International state
  const [country, setCountry] = useState(
    currentBuyer?.country && currentBuyer.country.toLowerCase() !== 'ghana'
      ? currentBuyer.country
      : ''
  );
  const [port, setPort] = useState<string>(
    currentBuyer?.port && !caps.isDomestic
      ? currentBuyer.port
      : PORTS_OF_DESTINATION[0]
  );
  const [intlCity, setIntlCity] = useState<string>(
    currentBuyer?.city || (!caps.isDomestic ? currentBuyer?.port || '' : '')
  );
  const [address, setAddress] = useState('');

  const [selectedDelivery, setSelectedDelivery] = useState<string>('');
  const [domesticPayMethod, setDomesticPayMethod] = useState<string>(
    PAYMENT_METHODS_DOMESTIC[0]
  );
  const [intlPayMethod, setIntlPayMethod] = useState<'PO' | 'Wire' | 'Prepay'>('PO');

  const [notes, setNotes] = useState('');
  const [buyerPoNumber, setBuyerPoNumber] = useState('');
  const [poFile, setPoFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [paystackConfig, setPaystackConfig] = useState<{
    configured: boolean;
    mode: string;
    enabledCurrencies: string[];
  } | null>(null);

  useEffect(() => {
    api.payments
      .getPaystackConfig()
      .then((cfg) => setPaystackConfig(cfg))
      .catch(() => {
        // Non-blocking fallback
      });
  }, []);

  // Hydrate buyer profile defaults once buyers array resolves from BackendSync on page reload
  const savedBranches = useMemo(
    () => (caps.isDomestic && !caps.isIndividual ? currentBuyer?.deliveryBranches || [] : []),
    [caps.isDomestic, caps.isIndividual, currentBuyer]
  );
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');

  const applySavedBranch = (branchId: string) => {
    setSelectedBranchId(branchId);
    const br = savedBranches.find((b) => b.id === branchId);
    if (!br) return;
    if (br.region) setRegion(br.region);
    if (br.city) setCity(br.city);
    setDigitalAddress(br.digitalAddress || '');
    if (br.contactName) setContactName(br.contactName);
    if (br.contactPhone) setPhone(br.contactPhone);
  };

  const hydratedBuyerIdRef = React.useRef<string | null>(null);
  useEffect(() => {
    if (!currentBuyer || hydratedBuyerIdRef.current === currentBuyer.id) return;
    hydratedBuyerIdRef.current = currentBuyer.id;
    const defaultBranch =
      caps.isDomestic && !caps.isIndividual
        ? (currentBuyer.deliveryBranches || []).find((b) => b.isDefault) ||
          (currentBuyer.deliveryBranches || [])[0]
        : undefined;
    if (defaultBranch) {
      setSelectedBranchId(defaultBranch.id);
    }
    setCompany((prev) =>
      prev || (caps.isIndividual ? currentBuyer.contact || user.name || '' : currentBuyer.company || user.company || '')
    );
    setContactName((prev) => prev || defaultBranch?.contactName || currentBuyer.contact || user.name || '');
    setPhone((prev) => prev || defaultBranch?.contactPhone || currentBuyer.phone || '');
    setRegion((prev) => prev || defaultBranch?.region || currentBuyer.region || '');
    setCity((prev) => prev || defaultBranch?.city || currentBuyer.city || '');
    setDigitalAddress((prev) => prev || defaultBranch?.digitalAddress || currentBuyer.digitalAddress || '');
    if (currentBuyer.country && currentBuyer.country.toLowerCase() !== 'ghana') {
      setCountry((prev) => prev || currentBuyer.country);
    }
    if (currentBuyer.port && !caps.isDomestic) {
      setPort((prev) => (prev === PORTS_OF_DESTINATION[0] ? currentBuyer.port : prev || currentBuyer.port));
    }
    setIntlCity((prev) => prev || currentBuyer.city || (!caps.isDomestic ? currentBuyer.port || '' : ''));
  }, [currentBuyer, caps.isIndividual, caps.isDomestic, user.name, user.company]);

  // Derived safe selections matching the buyer's current tier
  const effectiveDelivery =
    deliveryOptions.find((m) => m.name === selectedDelivery)?.name ||
    deliveryOptions[0]?.name ||
    '';
  const activeDeliveryObj = deliveryOptions.find((m) => m.name === effectiveDelivery);

  const effectiveDomesticPay = (domesticPaymentOptions as readonly string[]).includes(
    domesticPayMethod
  )
    ? domesticPayMethod
    : domesticPaymentOptions[0];

  const effectiveIntlPay = caps.canUseCommercialTerms
    ? intlPayMethod === 'Prepay'
      ? 'PO'
      : intlPayMethod
    : 'Prepay';

  const showPoUpload =
    caps.canUploadPO &&
    ((caps.isDomestic && effectiveDomesticPay.includes('Proforma')) ||
      (!caps.isDomestic && effectiveIntlPay === 'PO'));

  const totalCartons = cart.reduce((s, i) => s + Number(i.qty), 0);
  const exceedsVolumeCap =
    caps.maxCartonQty !== null && totalCartons > caps.maxCartonQty;
  const outOfStockProductIds = useMemo(() => {
    const ids = new Set<string>();
    for (const item of cart) {
      const prod = products.find((p) => p.id === item.productId);
      if (prod && isProductOutOfStock(prod)) {
        ids.add(item.productId);
      }
    }
    return ids;
  }, [cart, products]);
  const hasOutOfStockItems = outOfStockProductIds.size > 0;
  const cartPricing = useMemo(
    () => calculateCartPricing(cart, products, caps.currency, caps.canAccessWholesalePricing),
    [cart, products, caps.currency, caps.canAccessWholesalePricing]
  );
  const cargoLoad = useMemo(() => {
    const weightedItems = cart.map((item) => {
      const prod = products.find((p) => p.id === item.productId);
      return {
        cartons: Number(item.qty) || 0,
        weightPerCarton: prod?.weightPerCarton,
        pricingUnit: prod?.pricingUnit,
      };
    });
    return calculateCargoLoad(weightedItems);
  }, [cart, products]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      showToast('Your order cart is empty.', 'error');
      return;
    }
    if (hasOutOfStockItems) {
      showToast('Remove out-of-stock items from your cart before submitting this order.', 'error');
      return;
    }
    if (exceedsVolumeCap) {
      showToast(
        caps.isDomestic
          ? `Ghana Individual orders are limited to ${caps.maxCartonQty} cartons. Reduce quantity or upgrade instantly to a Ghana Wholesale Company Account for bulk orders and wholesale rates.`
          : `International Individual orders are limited to ${caps.maxCartonQty} cartons. Reduce quantity or apply to upgrade to a Verified International Company Account.`,
        'error'
      );
      return;
    }

    setLoading(true);
    try {
      const activeBuyerId = currentBuyer?.id || user.buyerId || '';
      const activeContact =
        contactName.trim() || currentBuyer?.contact || user.name || user.email;
      const activeCompany = caps.isIndividual
        ? activeContact
        : company.trim() || currentBuyer?.company || user.company || activeContact;

      const destinationStr = caps.isDomestic
        ? `${city.trim()}, ${region} Region`
        : caps.isIndividual
        ? [address.trim(), intlCity.trim(), country.trim()].filter(Boolean).join(', ')
        : port;

      const destinationCountry = caps.isDomestic ? 'Ghana' : country.trim();

      const chosenPaymentMethod = caps.isDomestic
        ? effectiveDomesticPay
        : caps.isIndividual
        ? '100% Upfront Air Settlement (USD)'
        : effectiveIntlPay === 'PO'
        ? 'Purchase Order / Commercial Proforma'
        : 'TT Bank Wire on Proforma';

      const order = await submitOrder({
        buyerId: activeBuyerId,
        buyerCompany: activeCompany,
        contactName: activeContact,
        contactPhone: phone.trim() || currentBuyer?.phone || undefined,
        shippingAddress: address.trim() || undefined,
        destination: destinationStr,
        country: destinationCountry,
        incoterm: effectiveDelivery,
        shippingNotes: notes.trim(),
        marketType: caps.market,
        currency: caps.currency,
        region: caps.isDomestic ? region : undefined,
        city: caps.isDomestic ? city.trim() : intlCity.trim() || undefined,
        digitalAddress: caps.isDomestic ? digitalAddress.trim() : undefined,
        deliveryMethod: effectiveDelivery,
        paymentMethodUsed: chosenPaymentMethod,
        buyerPoNumber: !caps.isIndividual ? buyerPoNumber.trim() || undefined : undefined,
      });

      // Upload attached Purchase Order when eligible (Ghana Company or Verified International Company)
      if (poFile && showPoUpload) {
        try {
          const uploaded = await api.upload.document(poFile);
          const formattedSize =
            poFile.size >= 1024 * 1024
              ? `${(poFile.size / (1024 * 1024)).toFixed(1)} MB`
              : `${Math.max(1, Math.round(poFile.size / 1024))} KB`;
          await api.documents.create({
            name: poFile.name,
            type: 'Purchase Order',
            orderId: order.id,
            buyerId: order.buyerId,
            size: formattedSize,
            storagePath: uploaded.key || uploaded.url,
          });
        } catch (uploadErr) {
          console.warn('Purchase order file attachment note:', uploadErr);
          showToast(
            'Order submitted, but the PO attachment could not be uploaded. You can email it to sales@nyulifoods.com.',
            'error'
          );
        }
      }

      // If a Ghana buyer selected Mobile Money on a priced GHS order and Paystack is configured,
      // redirect immediately to Paystack Hosted Checkout (with safe fallback to order page)
      const shouldRedirectPaystack =
        caps.isDomestic &&
        chosenPaymentMethod.includes('Mobile Money') &&
        Boolean(paystackConfig?.configured) &&
        Boolean(paystackConfig?.enabledCurrencies.includes('GHS')) &&
        typeof order.balanceAmount === 'number' &&
        order.balanceAmount > 0;

      if (shouldRedirectPaystack) {
        try {
          const init = await api.payments.initializePaystack(order.id);
          if (!/^https:\/\//i.test(init.authorizationUrl || '')) {
            throw new Error('Invalid Paystack checkout URL returned by server.');
          }
          showToast(`Order ${order.id} created — redirecting to Paystack MoMo Checkout...`);
          window.location.assign(init.authorizationUrl);
          return;
        } catch (psErr: unknown) {
          const msg =
            psErr instanceof Error
              ? psErr.message
              : 'Paystack checkout could not start right now.';
          showToast(
            `Order ${order.id} was saved, but Paystack redirect failed (${msg}). You can retry payment from your order page.`,
            'error'
          );
          router.push(`/portal/orders/${order.id}`);
          return;
        }
      }

      showToast(
        caps.isDomestic
          ? `Order ${order.id} submitted to NYULI Ghana Operations.`
          : caps.isIndividual
          ? `Air-parcel order ${order.id} submitted for freight confirmation.`
          : `Export consignment ${order.id} submitted to NYULI Export Desk.`
      );
      router.push(`/portal/order-confirmation/${order.id}`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Failed to submit order. Please try again.';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="bg-white border border-hairline rounded p-12 text-center max-w-[600px] mx-auto my-12">
        <div className="w-12 h-12 rounded-full bg-sage text-forest mx-auto flex items-center justify-center mb-4">
          <ShoppingCart className="w-6 h-6" />
        </div>
        <h3 className="font-heading font-semibold text-[18px] text-ink mb-1.5">
          Your order cart is empty
        </h3>
        <p className="text-[14px] text-ink-secondary mb-6">
          Explore our available agricultural produce and select carton quantities to prepare your order.
        </p>
        <Link
          href="/portal/catalog"
          className="bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-5 py-2.5 rounded transition-colors inline-block shadow-xs"
        >
          Browse {caps.navLabels.catalog}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Account Tier Lock, Line Items, Destination & Logistics, Payment */}
      <div className="lg:col-span-8 space-y-6">
        {/* Account Tier Channel Banner (Locked to Registered Tier) */}
        <div className="bg-white border border-hairline rounded p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded bg-sage/70 text-forest flex items-center justify-center shrink-0 mt-0.5">
              {caps.isDomestic ? (
                <MapPin className="w-4 h-4" />
              ) : caps.canUseSeaFreight ? (
                <Globe className="w-4 h-4" />
              ) : (
                <Plane className="w-4 h-4" />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-heading font-semibold text-[15.5px] text-ink">
                  {caps.tierLabel}
                </h2>
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-forest bg-sage/70 px-2 py-0.5 rounded">
                  {caps.currencyLabel}
                </span>
              </div>
              <p className="text-[12.5px] text-ink-secondary mt-0.5 leading-snug">
                {caps.tierSummary}
              </p>
            </div>
          </div>

          {(caps.canUpgradeToGhanaCompany || caps.canUpgradeToInternationalCompany) && (
            <Link
              href="/portal/settings#upgrade"
              className="shrink-0 inline-flex items-center gap-1.5 text-[12px] font-semibold text-forest hover:underline bg-offwhite border border-hairline px-3 py-1.5 rounded self-start sm:self-center"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Upgrade Account</span>
            </Link>
          )}
        </div>

        {/* Personal Carton Cap Alert for Individual Accounts (Ghana & International) */}
        {exceedsVolumeCap && (
          <div
            role="alert"
            className="rounded border border-gold/60 bg-gold-soft/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[13px]"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-[#7A5908] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-ink">
                  {caps.isDomestic
                    ? `Order exceeds the ${caps.maxCartonQty}-carton Ghana Individual limit (${totalCartons} cartons in cart)`
                    : `Order exceeds the ${caps.maxCartonQty}-carton personal air-parcel limit (${totalCartons} cartons in cart)`}
                </p>
                <p className="text-[12.5px] text-ink-secondary mt-0.5">
                  {caps.isDomestic
                    ? `Reduce your cart to ${caps.maxCartonQty} cartons or fewer for personal delivery, or upgrade instantly to a Ghana Wholesale Company Account to unlock bulk volumes and wholesale rates.`
                    : `Reduce your cart to ${caps.maxCartonQty} cartons or fewer for personal air delivery, or apply to upgrade to a Verified International Company Account for bulk & sea container volumes.`}
                </p>
              </div>
            </div>
            <Link
              href="/portal/settings#upgrade"
              className="shrink-0 px-3.5 py-2 rounded bg-forest hover:bg-forest-dark text-white text-[12px] font-medium transition-colors text-center"
            >
              {caps.isDomestic ? 'Upgrade to Wholesale Company' : 'Apply for Company Upgrade'}
            </Link>
          </div>
        )}

        {/* Wholesale Rates Upgrade Prompt for Individual Accounts */}
        {caps.isIndividual && !exceedsVolumeCap && (
          <div className="rounded border border-hairline bg-sage/30 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12.5px]">
            <p className="text-ink-secondary">
              <strong className="text-ink">Standard Retail Pricing Applied:</strong> Wholesale bulk discounts and orders above {caps.maxCartonQty} cartons are reserved for Company accounts.
            </p>
            <Link
              href="/portal/settings#upgrade"
              className="shrink-0 font-semibold text-forest hover:underline"
            >
              Upgrade to Company for Wholesale Rates &rarr;
            </Link>
          </div>
        )}

        {/* Out-of-stock guard banner */}
        {hasOutOfStockItems && (
          <div className="bg-red-50 border border-red-200 rounded p-4 flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <div className="text-[13px] text-red-900">
              <p className="font-semibold">Some items in your cart are currently out of stock</p>
              <p className="text-red-800 mt-0.5">
                Please remove the highlighted out-of-stock produce item(s) below before confirming your order.
              </p>
            </div>
          </div>
        )}

        {/* 1. Order Items */}
        <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs">
          <div className="px-6 py-4 border-b border-hairline flex items-center justify-between">
            <h3 className="font-heading font-semibold text-[16px] text-ink">
              1. Selected Produce Items
            </h3>
            <span className="text-[12.5px] text-ink-secondary">
              {cart.length} item{cart.length === 1 ? '' : 's'}
              {caps.maxCartonQty ? ` · Max ${caps.maxCartonQty} cartons total` : ''}
            </span>
          </div>

          <div className="divide-y divide-hairline">
            {cartPricing.lines.map(({ cartItem: item, line }, idx) => {
              const itemOutOfStock = outOfStockProductIds.has(item.productId);
              return (
              <div
                key={item.productId}
                className={`px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  itemOutOfStock ? 'bg-red-50/50' : ''
                }`}
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-[14.5px] text-ink">{item.name}</p>
                    {itemOutOfStock && (
                      <span className="text-[10.5px] font-semibold uppercase tracking-wider bg-red-100 text-red-800 border border-red-200 px-2 py-0.5 rounded">
                        Out of Stock
                      </span>
                    )}
                    {!itemOutOfStock && line?.tierApplied === 'wholesale' && (
                      <span className="text-[10.5px] font-semibold uppercase tracking-wider bg-sage text-forest px-2 py-0.5 rounded">
                        Wholesale Rate
                      </span>
                    )}
                  </div>
                  <p className="text-[12.5px] text-ink-secondary tabular-nums mt-0.5">
                    {line && line.unitPrice !== null
                      ? `${formatMoney(line.unitPrice, caps.currency)} / ${line.pricingUnit}` +
                        (line.pricingUnit === 'kg' || line.pricingUnit === 'lb'
                          ? ` · ${line.totalUnits} ${line.pricingUnit} total (${line.unitsPerCarton} ${line.pricingUnit}/carton)`
                          : '')
                      : `Packaging: ${item.unit} · Quote on Proforma`}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {line && line.lineTotal !== null && (
                    <div className="text-right mr-2">
                      <p className="text-[14px] font-semibold text-ink tabular-nums">
                        {formatMoney(line.lineTotal, caps.currency)}
                      </p>
                      <p className="text-[11px] text-ink-secondary tabular-nums">
                        {formatMoney(line.pricePerCarton, caps.currency)} / carton
                      </p>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="text-[12.5px] text-ink-secondary">Cartons:</span>
                    <input
                      type="number"
                      min={1}
                      step={1}
                      max={caps.maxCartonQty ?? undefined}
                      value={item.qty}
                      onChange={(e) =>
                        updateCartQty(idx, Math.max(1, Math.floor(Number(e.target.value)) || 1))
                      }
                      className="input-field w-24 text-center tabular-nums font-semibold"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeCartItem(idx)}
                    className="p-1.5 text-red-700 hover:bg-red-50 rounded transition-colors cursor-pointer"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              );
            })}
          </div>
        </div>

        {/* 2. Logistics & Delivery Destination */}
        <div className="bg-white border border-hairline rounded p-6 space-y-4 shadow-2xs">
          <div className="flex items-center justify-between border-b border-hairline pb-3">
            <h3 className="font-heading font-semibold text-[16px] text-ink flex items-center gap-2">
              {caps.isDomestic ? (
                <>
                  <Truck className="w-4 h-4 text-forest" />
                  <span>2. Ghana Cold-Chain Delivery Details</span>
                </>
              ) : caps.isIndividual ? (
                <>
                  <Plane className="w-4 h-4 text-forest" />
                  <span>2. International Air Parcel Delivery Details</span>
                </>
              ) : (
                <>
                  <Globe className="w-4 h-4 text-forest" />
                  <span>2. International Commercial Export Destination</span>
                </>
              )}
            </h3>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-forest bg-sage/60 px-2 py-0.5 rounded">
              {caps.tierShortLabel}
            </span>
          </div>

          {/* Saved Delivery Branch Quick-Picker (Ghana Wholesale Company) */}
          {caps.isDomestic && !caps.isIndividual && (
            <div className="bg-offwhite/80 border border-hairline rounded p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex-1 min-w-0">
                <label className="block text-[11.5px] font-semibold uppercase tracking-wider text-ink-secondary mb-1">
                  Deliver to Saved Branch
                </label>
                {savedBranches.length > 0 ? (
                  <select
                    value={selectedBranchId}
                    onChange={(e) => applySavedBranch(e.target.value)}
                    className="input-field text-[13px] w-full sm:max-w-[340px]"
                  >
                    <option value="">Custom receiving location</option>
                    {savedBranches.map((br) => (
                      <option key={br.id} value={br.id}>
                        {br.label} — {br.city}, {br.region}
                        {br.digitalAddress ? ` (${br.digitalAddress})` : ''}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-[12.5px] text-ink-secondary">
                    Delivering to multiple stores or kitchens? Save branch GPS &amp; receivers in settings.
                  </p>
                )}
              </div>
              <Link
                href="/portal/settings#branches"
                className="text-[12px] font-semibold text-forest hover:underline shrink-0"
              >
                Manage branches &rarr;
              </Link>
            </div>
          )}

          {/* Buyer Identity Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {!caps.isIndividual && (
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  {caps.isDomestic ? 'Business / Company Name *' : 'Company Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="input-field"
                />
              </div>
            )}

            {!caps.isIndividual && (
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Your Internal PO Reference # (Optional)
                </label>
                <input
                  type="text"
                  value={buyerPoNumber}
                  onChange={(e) => setBuyerPoNumber(e.target.value)}
                  placeholder={caps.isDomestic ? 'e.g. PO-GH-2026-041' : 'e.g. PO-UK-2026-8841'}
                  maxLength={80}
                  className="input-field font-mono"
                />
              </div>
            )}

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                {caps.isIndividual ? 'Recipient Full Name *' : 'Receiving Contact Person *'}
              </label>
              <input
                type="text"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Phone / WhatsApp Number *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={caps.isDomestic ? '+233 24 450 2917' : '+44 20 0000 0000'}
                className="input-field"
              />
            </div>
          </div>

          {/* Customs Compliance Summary (International Company) */}
          {!caps.isDomestic && !caps.isIndividual && (
            <div className="bg-offwhite/80 border border-hairline rounded p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12.5px]">
              <div className="text-ink-secondary">
                {currentBuyer?.eoriNumber || currentBuyer?.notifyPartyName ? (
                  <span>
                    <strong className="text-ink">Customs Profile on File:</strong>{' '}
                    {[
                      currentBuyer?.eoriNumber ? `EORI/ID: ${currentBuyer.eoriNumber}` : '',
                      currentBuyer?.notifyPartyName ? `Broker: ${currentBuyer.notifyPartyName}` : '',
                    ]
                      .filter(Boolean)
                      .join(' | ')}
                  </span>
                ) : (
                  <span>
                    Need EORI, FDA ID, or Customs Broker printed on your Commercial Invoice &amp; Packing List?
                  </span>
                )}
              </div>
              <Link
                href="/portal/settings#compliance"
                className="text-[12px] font-semibold text-forest hover:underline shrink-0"
              >
                {currentBuyer?.eoriNumber || currentBuyer?.notifyPartyName
                  ? 'Edit compliance profile'
                  : 'Add customs profile'}
              </Link>
            </div>
          )}

          {/* Tier-Specific Destination & Delivery Method Fields */}
          {caps.isDomestic ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    Ghana Region *
                  </label>
                  <select
                    required
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="input-field cursor-pointer"
                  >
                    <option value="">Select Ghana region...</option>
                    {GHANA_REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r} Region
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    City / Town *
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    list="checkout-ghana-cities"
                    placeholder="e.g. Kumasi, Accra, Tema"
                    className="input-field"
                  />
                  <datalist id="checkout-ghana-cities">
                    {GHANA_MAJOR_CITIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    Delivery Method *
                  </label>
                  <select
                    value={effectiveDelivery}
                    onChange={(e) => setSelectedDelivery(e.target.value)}
                    className="input-field cursor-pointer"
                  >
                    {deliveryOptions.map((m) => (
                      <option key={m.id} value={m.name}>
                        {m.name} {m.feeStructure ? `(${m.feeStructure})` : ''}
                      </option>
                    ))}
                  </select>
                  {activeDeliveryObj &&
                    (activeDeliveryObj.estimatedWindow || activeDeliveryObj.description) && (
                      <div className="mt-1.5 p-2 bg-sage/35 border border-sage-dark/40 rounded text-[11.5px] text-ink-secondary">
                        {activeDeliveryObj.estimatedWindow && (
                          <div className="flex items-center gap-1.5 font-medium text-forest">
                            <Clock className="w-3 h-3 shrink-0" />
                            <span>Window: {activeDeliveryObj.estimatedWindow}</span>
                          </div>
                        )}
                        {activeDeliveryObj.description && (
                          <p className="mt-0.5 text-ink leading-snug">
                            {activeDeliveryObj.description}
                          </p>
                        )}
                      </div>
                    )}
                </div>

                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    GhanaPost GPS Digital Address (Optional)
                  </label>
                  <input
                    type="text"
                    value={digitalAddress}
                    onChange={(e) => setDigitalAddress(e.target.value)}
                    placeholder="e.g. AK-W535-55450"
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Street Address &amp; Delivery Landmarks
                </label>
                <input
                  type="text"
                  placeholder={
                    caps.isIndividual
                      ? 'House number, street name, or nearby landmark'
                      : 'Warehouse gate, receiving dock, or business branch landmark'
                  }
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="input-field"
                />
              </div>
            </>
          ) : caps.isIndividual ? (
            /* International Individual: Personal Air Express / Door-to-Door */
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    Destination Country *
                  </label>
                  <input
                    type="text"
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="e.g. United Kingdom, USA, Canada, Germany"
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    City &amp; Postal / ZIP Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={intlCity}
                    onChange={(e) => setIntlCity(e.target.value)}
                    placeholder="e.g. London SW1A 1AA"
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    Street Delivery Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Apartment / House No. and Street Name"
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    International Air Shipping Method *
                  </label>
                  <select
                    value={effectiveDelivery}
                    onChange={(e) => setSelectedDelivery(e.target.value)}
                    className="input-field cursor-pointer"
                  >
                    {deliveryOptions.map((m) => (
                      <option key={m.id} value={m.name}>
                        {m.name} {m.estimatedWindow ? `(${m.estimatedWindow})` : ''}
                      </option>
                    ))}
                  </select>
                  {activeDeliveryObj?.description && (
                    <p className="text-[11.5px] text-ink-secondary mt-1">
                      {activeDeliveryObj.description}
                    </p>
                  )}
                </div>
              </div>
            </>
          ) : (
            /* Verified International Company: Full Sea/Air Freight & Incoterms */
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    Destination Country *
                  </label>
                  <input
                    type="text"
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="e.g. Netherlands, United Kingdom, USA"
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    Destination Port of Entry *
                  </label>
                  <select
                    value={port}
                    onChange={(e) => setPort(e.target.value)}
                    className="input-field cursor-pointer"
                  >
                    {!PORTS_OF_DESTINATION.includes(
                      port as (typeof PORTS_OF_DESTINATION)[number]
                    ) &&
                      port && <option value={port}>{port}</option>}
                    {PORTS_OF_DESTINATION.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    Incoterms 2020 &amp; Ocean / Air Freight Route *
                  </label>
                  <select
                    value={effectiveDelivery}
                    onChange={(e) => setSelectedDelivery(e.target.value)}
                    className="input-field cursor-pointer"
                  >
                    {deliveryOptions.map((m) => (
                      <option key={m.id} value={m.name}>
                        {m.name} {m.feeStructure ? `[${m.feeStructure}]` : ''}
                      </option>
                    ))}
                  </select>

                  {activeDeliveryObj &&
                    (activeDeliveryObj.estimatedWindow || activeDeliveryObj.description) && (
                      <div className="mt-1.5 p-2 bg-sage/35 border border-sage-dark/40 rounded text-[11.5px] text-ink-secondary">
                        {activeDeliveryObj.estimatedWindow && (
                          <div className="flex items-center gap-1.5 font-medium text-forest">
                            <Clock className="w-3 h-3 shrink-0" />
                            <span>Transit Window: {activeDeliveryObj.estimatedWindow}</span>
                          </div>
                        )}
                        {activeDeliveryObj.description && (
                          <p className="mt-0.5 text-ink leading-snug">
                            {activeDeliveryObj.description}
                          </p>
                        )}
                      </div>
                    )}
                </div>

                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    Cold Storage Terminal / Warehouse Address (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Receiving cold-store or port terminal"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block text-[12.5px] font-medium text-ink mb-1">
              {caps.isIndividual
                ? 'Delivery Instructions (Optional)'
                : 'Custom Handling, Packaging & Cold-Chain Notes'}
            </label>
            <textarea
              rows={2}
              placeholder={
                caps.isDomestic
                  ? 'Preferred delivery time window, gate instructions, or storage notes...'
                  : caps.isIndividual
                  ? 'Delivery instructions, phone contact preference, or packing notes...'
                  : 'Preferred carrier/shipping line, palletization, carton markings, or phytosanitary instructions...'
              }
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input-field"
            />
          </div>
        </div>

        {/* 3. Payment Method (Tailored Strictly to Account Tier) */}
        <div className="bg-white border border-hairline rounded p-6 space-y-4 shadow-2xs">
          <h3 className="font-heading font-semibold text-[16px] text-ink">
            {caps.canUseCommercialTerms
              ? '3. Payment Method & Commercial Terms'
              : '3. Payment Method'}
          </h3>

          {caps.isDomestic ? (
            <div className="space-y-3">
              {domesticPaymentOptions.map((method) => {
                const isSelected = effectiveDomesticPay === method;
                return (
                  <label
                    key={method}
                    className={`border rounded-lg p-4 cursor-pointer flex items-start gap-3 transition-colors ${
                      isSelected
                        ? 'border-forest bg-sage/35'
                        : 'border-hairline hover:bg-offwhite/50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="domesticPay"
                      value={method}
                      checked={isSelected}
                      onChange={() => setDomesticPayMethod(method)}
                      className="mt-1 accent-forest"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        {method.includes('Mobile Money') && (
                          <Smartphone className="w-4 h-4 text-forest" />
                        )}
                        {method.includes('Bank') && (
                          <CreditCard className="w-4 h-4 text-forest" />
                        )}
                        {method.includes('Proforma') && (
                          <FileText className="w-4 h-4 text-forest" />
                        )}
                        <p className="text-[13.5px] font-semibold text-ink">{method}</p>
                        {method.includes('Mobile Money') && paystackConfig?.configured && (
                          <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-forest/10 text-forest">
                            Paystack Instant{paystackConfig.mode === 'test' ? ' · Test Mode' : ''}
                          </span>
                        )}
                      </div>
                      <p className="text-[12px] text-ink-secondary mt-0.5">
                        {method.includes('Mobile Money')
                          ? paystackConfig?.configured
                            ? 'Pay securely via MTN MoMo, Telecel Cash, AirtelTigo Money, or Card via Paystack Hosted Checkout right after submitting.'
                            : 'Upfront payment settlement via MTN MoMo or Telecel Cash upon order confirmation.'
                          : method.includes('Bank')
                          ? 'Direct transfer via GhIPSS Instant Pay / bank transfer in GHS.'
                          : 'Official VAT commercial Proforma Invoice & Purchase Order billing for registered businesses.'}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          ) : caps.isIndividual ? (
            <div className="border border-forest bg-sage/35 rounded-lg p-4 flex items-start gap-3">
              <CreditCard className="w-5 h-5 text-forest shrink-0 mt-0.5" />
              <div>
                <p className="text-[14px] font-semibold text-ink">
                  100% Prepayment Upon Air Freight Confirmation (USD)
                </p>
                <p className="text-[12.5px] text-ink-secondary mt-0.5 leading-relaxed">
                  After you submit, our team calculates exact cold-chain air shipping to your address and sends a single payment invoice (card or international wire). Orders dispatch once payment is confirmed.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label
                className={`border rounded p-4 cursor-pointer flex items-start gap-3 transition-colors ${
                  effectiveIntlPay === 'PO' ? 'border-forest bg-sage/35' : 'border-hairline'
                }`}
              >
                <input
                  type="radio"
                  name="intlPay"
                  value="PO"
                  checked={effectiveIntlPay === 'PO'}
                  onChange={() => setIntlPayMethod('PO')}
                  className="mt-1 accent-forest"
                />
                <div>
                  <p className="text-[14px] font-semibold text-ink">Submit Purchase Order</p>
                  <p className="text-[12.5px] text-ink-secondary mt-0.5">
                    Attach an official company PO. NYULI Foods will issue a binding commercial Proforma Invoice.
                  </p>
                </div>
              </label>

              <label
                className={`border rounded p-4 cursor-pointer flex items-start gap-3 transition-colors ${
                  effectiveIntlPay === 'Wire' ? 'border-forest bg-sage/35' : 'border-hairline'
                }`}
              >
                <input
                  type="radio"
                  name="intlPay"
                  value="Wire"
                  checked={effectiveIntlPay === 'Wire'}
                  onChange={() => setIntlPayMethod('Wire')}
                  className="mt-1 accent-forest"
                />
                <div>
                  <p className="text-[14px] font-semibold text-ink">
                    TT Bank Wire on Proforma
                  </p>
                  <p className="text-[12.5px] text-ink-secondary mt-0.5">
                    50% deposit upon proforma acceptance; balance against Bill of Lading / Air Waybill issuance.
                  </p>
                </div>
              </label>
            </div>
          )}

          {/* Official PO Upload — Available ONLY to Ghana Companies & Verified International Companies */}
          {showPoUpload && (
            <div className="border border-dashed border-hairline bg-offwhite rounded p-4">
              <label className="block text-[12.5px] font-medium text-ink mb-1.5 flex items-center gap-1.5">
                <Upload className="w-4 h-4 text-forest" />
                <span>Upload Official Company Purchase Order (PDF / DOCX / Image)</span>
              </label>
              <input
                type="file"
                accept=".pdf,.docx,.jpg,.jpeg,.png"
                onChange={(e) => setPoFile(e.target.files?.[0] || null)}
                className="text-[13px] text-ink-secondary"
              />
              {poFile && (
                <p className="text-[11.5px] text-forest mt-1.5 font-medium">
                  Attached: {poFile.name}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Order Summary Box */}
      <div className="lg:col-span-4 bg-white border border-hairline rounded p-6 space-y-4 sticky top-[88px] shadow-2xs">
        <h3 className="font-heading font-semibold text-[16px] text-ink border-b border-hairline pb-3 flex items-center justify-between">
          <span>Order Summary</span>
          <span className="text-[11px] font-bold uppercase tracking-wider text-forest bg-sage/50 px-2 py-0.5 rounded">
            {caps.currencyLabel}
          </span>
        </h3>

        <div className="text-[13px] space-y-2.5">
          <div className="flex justify-between">
            <span className="text-ink-secondary">Account Tier:</span>
            <span className="font-semibold text-ink">{caps.tierShortLabel}</span>
          </div>

          {!caps.isIndividual && buyerPoNumber.trim() && (
            <div className="flex justify-between">
              <span className="text-ink-secondary">Buyer PO Ref:</span>
              <span className="font-mono font-medium text-ink truncate max-w-[170px]">
                {buyerPoNumber.trim()}
              </span>
            </div>
          )}

          {caps.canUseSeaFreight && cargoLoad.totalKg > 0 && (
            <div className="bg-offwhite border border-hairline rounded p-3 space-y-1.5">
              <div className="flex items-center justify-between text-[12px]">
                <span className="text-ink-secondary font-medium">Est. Net Cargo Weight</span>
                <span className="font-semibold text-ink tabular-nums">
                  {cargoLoad.totalKg.toLocaleString()} kg ({cargoLoad.totalMetricTons.toFixed(2)} MT)
                </span>
              </div>
              <div className="w-full h-1.5 bg-hairline rounded-xs overflow-hidden">
                <div
                  className="h-full bg-forest transition-all duration-200"
                  style={{ width: `${Math.min(100, cargoLoad.fillPercent)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11.5px] text-ink-secondary tabular-nums">
                <span>Suggested unit: {cargoLoad.recommendedUnit}</span>
                <span className="font-medium text-ink">
                  {cargoLoad.fillPercent > 100
                    ? `${cargoLoad.fillPercent}% (Multi-unit)`
                    : `${cargoLoad.fillPercent}% capacity`}
                </span>
              </div>
            </div>
          )}

          <div className="flex justify-between">
            <span className="text-ink-secondary">Produce Lines:</span>
            <span className="font-medium text-ink">{cart.length} line(s)</span>
          </div>

          <div className="flex justify-between">
            <span className="text-ink-secondary">Total Volume:</span>
            <span
              className={`font-semibold tabular-nums ${
                exceedsVolumeCap ? 'text-red-700' : 'text-ink'
              }`}
            >
              {totalCartons} Cartons
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-ink-secondary">
              {caps.isDomestic
                ? 'Delivery Location:'
                : caps.isIndividual
                ? 'Delivery Destination:'
                : 'Destination Port:'}
            </span>
            <span className="font-medium text-ink truncate max-w-[170px] text-right">
              {caps.isDomestic
                ? `${city || '—'}, ${region}`
                : caps.isIndividual
                ? [intlCity, country].filter(Boolean).join(', ') || '—'
                : port}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-ink-secondary">
              {caps.canUseSeaFreight ? 'Freight / Incoterm:' : 'Delivery Method:'}
            </span>
            <span className="font-medium text-ink truncate max-w-[170px] text-right">
              {effectiveDelivery}
            </span>
          </div>

          <div className="flex justify-between border-t border-hairline pt-2.5">
            <span className="text-ink-secondary">Estimated Produce Total:</span>
            <span className="font-heading font-semibold text-[15px] text-ink tabular-nums">
              {cartPricing.displayTotal}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-ink-secondary">Billing Terms:</span>
            <span className="font-semibold text-forest">
              {caps.isDomestic
                ? caps.isIndividual
                  ? 'Upfront Settlement (GHS)'
                  : 'Wholesale Invoice (GHS)'
                : caps.isIndividual
                ? '100% Upfront Air Quote (USD)'
                : 'Commercial Proforma (USD)'}
            </span>
          </div>
        </div>

        <p className="text-[12px] text-ink-secondary bg-offwhite border border-hairline rounded p-3 leading-relaxed">
          {caps.isDomestic
            ? 'Submitting logs your order directly with the NYULI Operations Desk in Kumasi for cold-chain dispatch scheduling and live tracking.'
            : caps.isIndividual
            ? 'Submitting sends your air-parcel request to our Kumasi Operations Desk. We will confirm final air freight pricing and payment instructions before dispatch.'
            : 'Submitting generates a consignment tracking ID and alerts our Export Operations Desk in Kumasi to issue your formal commercial Proforma Invoice.'}
        </p>

        <button
          type="submit"
          disabled={loading || exceedsVolumeCap || hasOutOfStockItems}
          className="w-full bg-forest hover:bg-forest-dark text-white text-[14px] font-medium py-3 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-xs cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Submitting Order...</span>
            </>
          ) : (
            <>
              <span>
                {caps.isDomestic
                  ? 'Confirm Ghana Order'
                  : caps.isIndividual
                  ? 'Submit Air Parcel Order'
                  : 'Submit Export Purchase Order'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
