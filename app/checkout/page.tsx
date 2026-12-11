'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { usePlatformStore } from '@/lib/store';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import { hasValidClientSession } from '@/lib/auth';
import { calculateCartPricing, formatMoney } from '@/lib/pricing';
import { GHANA_REGIONS, GHANA_MAJOR_CITIES } from '@/lib/constants';
import { isProductOutOfStock } from '@/lib/utils';
import { CurrencyType, MarketType, PaystackConfig } from '@/types';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  CreditCard,
  Globe,
  Loader2,
  MapPin,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  Truck,
} from 'lucide-react';

export default function PublicGuestCheckoutPage() {
  const router = useRouter();
  const {
    cart,
    products,
    deliveryMethods,
    user,
    updateCartQty,
    removeCartItem,
    clearCart,
    syncFromBackend,
  } = usePlatformStore();
  const { showToast } = useToast();

  const [marketType, setMarketType] = useState<MarketType>('domestic');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [country, setCountry] = useState('Ghana');
  const [region, setRegion] = useState<string>(GHANA_REGIONS[0]);
  const [city, setCity] = useState<string>('Accra');
  const [digitalAddress, setDigitalAddress] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [deliveryMethod, setDeliveryMethod] = useState('');
  const [shippingNotes, setShippingNotes] = useState('');
  const [payNowOnline, setPayNowOnline] = useState(true);
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [paystackConfig, setPaystackConfig] = useState<PaystackConfig | null>(null);

  const isLoggedInBuyer =
    Boolean(user?.id && user?.email) && user.role === 'buyer' && hasValidClientSession();

  useEffect(() => {
    void syncFromBackend();
    api.payments
      .getPaystackConfig()
      .then((cfg) => setPaystackConfig(cfg))
      .catch(() => {});
  }, [syncFromBackend]);

  const currency: CurrencyType = marketType === 'domestic' ? 'GHS' : 'USD';

  // Filter live delivery methods for selected market (excluding ocean sea freight / company-only export terms)
  const availableDeliveryMethods = useMemo(() => {
    const seaRe = /(sea freight|ocean|reefer|container|fob|cif|cfr|vessel|maritime)/i;
    return deliveryMethods.filter((m) => {
      if (!m.isActive || m.marketType !== marketType) return false;
      if (seaRe.test(m.name)) return false;
      if (marketType === 'international' && m.eligibleAccountTypes === 'company') return false;
      return true;
    });
  }, [deliveryMethods, marketType]);

  useEffect(() => {
    if (availableDeliveryMethods.length > 0) {
      if (!availableDeliveryMethods.some((m) => m.name === deliveryMethod)) {
        setDeliveryMethod(availableDeliveryMethods[0].name);
      }
    } else {
      setDeliveryMethod(
        marketType === 'domestic'
          ? 'Cold-Chain Van Road Delivery to Door'
          : 'Air Freight Cold-Chain Express'
      );
    }
  }, [availableDeliveryMethods, deliveryMethod, marketType]);

  const pricing = useMemo(
    () => calculateCartPricing(cart, products, currency, true),
    [cart, products, currency]
  );

  const outOfStockItems = useMemo(
    () =>
      cart.filter((item) => {
        const prod = products.find((p) => p.id === item.productId);
        return prod ? isProductOutOfStock(prod) : false;
      }),
    [cart, products]
  );

  const paystackReadyForOrder = Boolean(
    paystackConfig?.configured &&
      paystackConfig.enabledCurrencies.includes(currency) &&
      pricing.allPriced &&
      pricing.pricedSubtotal > 0
  );

  const handleMarketSwitch = (nextMarket: MarketType) => {
    setMarketType(nextMarket);
    if (nextMarket === 'domestic') {
      setCountry('Ghana');
      setRegion(region || GHANA_REGIONS[0]);
      setCity(city || 'Accra');
    } else {
      if (country.trim().toLowerCase() === 'ghana') {
        setCountry('');
      }
      setCity('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      showToast('Your cart is empty. Add produce from the catalog first.', 'error');
      return;
    }
    if (outOfStockItems.length > 0) {
      showToast('Remove out-of-stock items from your cart before placing your order.', 'error');
      return;
    }
    if (marketType === 'international' && (!country.trim() || country.trim().toLowerCase() === 'ghana')) {
      showToast('Please enter your international destination country.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const result = await api.publicCommerce.checkout({
        contact_name: contactName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        company: company.trim() || undefined,
        market_type: marketType,
        country: marketType === 'domestic' ? 'Ghana' : country.trim(),
        region: marketType === 'domestic' ? region : undefined,
        city: city.trim() || undefined,
        digital_address: marketType === 'domestic' ? digitalAddress.trim() || undefined : undefined,
        shipping_address: shippingAddress.trim() || undefined,
        destination:
          marketType === 'domestic'
            ? [city.trim(), region].filter(Boolean).join(', ')
            : [city.trim(), country.trim()].filter(Boolean).join(', '),
        delivery_method: deliveryMethod || undefined,
        shipping_notes: shippingNotes.trim() || undefined,
        items: cart.map((item) => ({
          product_id: item.productId,
          cartons: Math.max(1, Math.floor(Number(item.qty) || 1)),
        })),
        website_hp: honeypot || undefined,
      });

      clearCart();
      showToast(
        `Order ${result.orderId} created! Tracking code ${result.trackingCode} sent to ${email.trim()}.`
      );

      // Instant Paystack Hosted Checkout redirect when eligible and chosen
      if (result.paystackEligible && payNowOnline) {
        try {
          const callbackUrl = `${window.location.origin}/track/${encodeURIComponent(result.trackingCode)}`;
          const ps = await api.publicCommerce.initializePaystack(
            result.trackingCode,
            callbackUrl
          );
          if (ps.authorizationUrl && ps.authorizationUrl.startsWith('https://')) {
            window.location.href = ps.authorizationUrl;
            return;
          }
        } catch (psErr: unknown) {
          const msg =
            psErr instanceof Error
              ? psErr.message
              : 'Order placed, but online payment could not start immediately. You can pay from your tracking page.';
          showToast(msg, 'error');
        }
      }

      router.push(`/track/${encodeURIComponent(result.trackingCode)}?placed=1`);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Unable to complete checkout right now.';
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-offwhite text-ink flex flex-col">
      <PublicHeader />

      <main className="flex-1 pt-28 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1140px] mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <Link
                href="/products"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-forest hover:underline mb-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Continue Browsing Produce</span>
              </Link>
              <h1 className="font-heading font-semibold text-[26px] sm:text-[32px] text-ink leading-tight">
                Direct Checkout
              </h1>
              <p className="text-[13.5px] text-ink-secondary mt-1">
                Order immediately without creating an account. Wholesale volume discounts apply automatically, and we&apos;ll email you a live tracking code.
              </p>
            </div>
            <Link
              href="/track"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-secondary hover:text-forest bg-white border border-hairline px-3.5 py-2 rounded transition-colors self-start"
            >
              <Package className="w-4 h-4 text-forest" />
              <span>Track an Existing Order</span>
            </Link>
          </div>

          {isLoggedInBuyer && (
            <div className="bg-sage/50 border border-forest/20 rounded p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-[13px] text-ink">
                <strong className="font-semibold text-forest">Signed in as {user.name}.</strong>{' '}
                Want to use your saved delivery branches, PO numbers, or company history?
              </div>
              <Link
                href="/portal/checkout"
                className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[12.5px] font-medium px-4 py-2 rounded transition-colors shrink-0"
              >
                <span>Use Buyer Portal Checkout</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          {cart.length === 0 ? (
            <div className="bg-white border border-hairline rounded p-12 text-center max-w-[540px] mx-auto shadow-2xs">
              <div className="w-12 h-12 rounded-full bg-offwhite border border-hairline flex items-center justify-center text-ink-secondary mx-auto mb-3">
                <ShoppingCart className="w-5 h-5" />
              </div>
              <h2 className="font-heading font-semibold text-[18px] text-ink mb-1.5">
                Your cart is currently empty
              </h2>
              <p className="text-[13.5px] text-ink-secondary mb-6">
                Add fresh or frozen Ghanaian produce cartons from our catalog to unlock automatic retail &amp; wholesale pricing.
              </p>
              <Link
                href="/products"
                className="inline-flex items-center gap-2 bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-5 py-2.5 rounded transition-colors"
              >
                <span>Browse Products</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Customer & Delivery Form */}
              <div className="lg:col-span-7 space-y-5">
                {/* Invisible anti-spam honeypot */}
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  className="hidden"
                  aria-hidden="true"
                />

                {/* 1. Delivery Market */}
                <div className="bg-white border border-hairline rounded p-5 sm:p-6 shadow-2xs space-y-4">
                  <h2 className="font-heading font-semibold text-[16px] text-ink flex items-center gap-2">
                    <Globe className="w-4 h-4 text-forest" />
                    <span>1. Delivery Destination Market</span>
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handleMarketSwitch('domestic')}
                      className={`p-3.5 rounded border text-left transition-all cursor-pointer ${
                        marketType === 'domestic'
                          ? 'border-forest bg-sage/35 ring-1 ring-forest'
                          : 'border-hairline hover:bg-offwhite'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-[13.5px] text-ink flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-forest" />
                          Ghana Delivery
                        </span>
                        <span className="text-[11px] font-semibold text-forest bg-white border border-forest/20 px-2 py-0.5 rounded">
                          GHS
                        </span>
                      </div>
                      <p className="text-[12px] text-ink-secondary">
                        Cold-chain van delivery across Ghana with instant MoMo, Card &amp; Bank payment.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleMarketSwitch('international')}
                      className={`p-3.5 rounded border text-left transition-all cursor-pointer ${
                        marketType === 'international'
                          ? 'border-forest bg-sage/35 ring-1 ring-forest'
                          : 'border-hairline hover:bg-offwhite'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-[13.5px] text-ink flex items-center gap-1.5">
                          <Globe className="w-4 h-4 text-forest" />
                          International Air Express
                        </span>
                        <span className="text-[11px] font-semibold text-forest bg-white border border-forest/20 px-2 py-0.5 rounded">
                          USD
                        </span>
                      </div>
                      <p className="text-[12px] text-ink-secondary">
                        Direct air express shipment worldwide. Need ocean reefer containers?{' '}
                        <span className="text-forest font-medium">Register a Company Account.</span>
                      </p>
                    </button>
                  </div>
                </div>

                {/* 2. Contact Information (for Tracking Code Email) */}
                <div className="bg-white border border-hairline rounded p-5 sm:p-6 shadow-2xs space-y-4">
                  <div>
                    <h2 className="font-heading font-semibold text-[16px] text-ink">
                      2. Contact Details &amp; Tracking Email
                    </h2>
                    <p className="text-[12.5px] text-ink-secondary mt-0.5">
                      We will send your order confirmation, receipt, and live tracking code to this email.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[12.5px] font-medium text-ink mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="e.g. Kwame Mensah"
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="block text-[12.5px] font-medium text-ink mb-1">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="block text-[12.5px] font-medium text-ink mb-1">
                        Phone / WhatsApp *
                      </label>
                      <input
                        type="tel"
                        required
                        minLength={5}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={marketType === 'domestic' ? '+233 24 000 0000' : '+44 7700 900000'}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="block text-[12.5px] font-medium text-ink mb-1">
                        Business / Restaurant Name <span className="text-ink-muted">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Optional for personal orders"
                        className="input-field"
                      />
                    </div>
                  </div>
                </div>

                {/* 3. Delivery Address & Fulfillment Method */}
                <div className="bg-white border border-hairline rounded p-5 sm:p-6 shadow-2xs space-y-4">
                  <h2 className="font-heading font-semibold text-[16px] text-ink flex items-center gap-2">
                    <Truck className="w-4 h-4 text-forest" />
                    <span>3. Delivery Address &amp; Fulfillment</span>
                  </h2>

                  {marketType === 'domestic' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[12.5px] font-medium text-ink mb-1">
                          Region *
                        </label>
                        <select
                          value={region}
                          onChange={(e) => setRegion(e.target.value)}
                          className="input-field"
                        >
                          {GHANA_REGIONS.map((r) => (
                            <option key={r} value={r}>
                              {r}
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
                          list="ghana-cities-list"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="e.g. Accra, Kumasi"
                          className="input-field"
                        />
                        <datalist id="ghana-cities-list">
                          {GHANA_MAJOR_CITIES.map((c) => (
                            <option key={c} value={c} />
                          ))}
                        </datalist>
                      </div>
                      <div>
                        <label className="block text-[12.5px] font-medium text-ink mb-1">
                          GhanaPost GPS <span className="text-ink-muted">(Optional)</span>
                        </label>
                        <input
                          type="text"
                          value={digitalAddress}
                          onChange={(e) => setDigitalAddress(e.target.value)}
                          placeholder="e.g. GA-184-2201"
                          className="input-field"
                        />
                      </div>
                    </div>
                  ) : (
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
                          placeholder="e.g. United Kingdom, USA, Germany"
                          className="input-field"
                        />
                      </div>
                      <div>
                        <label className="block text-[12.5px] font-medium text-ink mb-1">
                          City / Destination Hub *
                        </label>
                        <input
                          type="text"
                          required
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="e.g. London, New York"
                          className="input-field"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-[12.5px] font-medium text-ink mb-1">
                      Street / Delivery Address *
                    </label>
                    <input
                      type="text"
                      required
                      value={shippingAddress}
                      onChange={(e) => setShippingAddress(e.target.value)}
                      placeholder="House/plot number, landmark, or warehouse receiving dock"
                      className="input-field"
                    />
                  </div>

                  {availableDeliveryMethods.length > 0 && (
                    <div>
                      <label className="block text-[12.5px] font-medium text-ink mb-1.5">
                        Delivery Method
                      </label>
                      <div className="space-y-2">
                        {availableDeliveryMethods.map((dm) => (
                          <label
                            key={dm.id}
                            className={`flex items-start gap-3 p-3 rounded border cursor-pointer transition-colors ${
                              deliveryMethod === dm.name
                                ? 'border-forest bg-sage/25'
                                : 'border-hairline hover:bg-offwhite/60'
                            }`}
                          >
                            <input
                              type="radio"
                              name="deliveryMethod"
                              checked={deliveryMethod === dm.name}
                              onChange={() => setDeliveryMethod(dm.name)}
                              className="mt-1 accent-forest"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-medium text-[13px] text-ink">{dm.name}</span>
                                <span className="text-[11.5px] font-medium text-forest shrink-0">
                                  {dm.estimatedWindow}
                                </span>
                              </div>
                              {dm.description && (
                                <p className="text-[12px] text-ink-secondary mt-0.5">{dm.description}</p>
                              )}
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-[12.5px] font-medium text-ink mb-1">
                      Delivery Instructions <span className="text-ink-muted">(Optional)</span>
                    </label>
                    <textarea
                      rows={2}
                      value={shippingNotes}
                      onChange={(e) => setShippingNotes(e.target.value)}
                      placeholder="Preferred delivery window, receiving contact, or cold-storage notes..."
                      className="input-field"
                    />
                  </div>
                </div>
              </div>

              {/* Right Column: Sticky Order Summary & Payment */}
              <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
                <div className="bg-white border border-hairline rounded p-5 sm:p-6 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-heading font-semibold text-[16px] text-ink">
                      Order Summary ({currency})
                    </h2>
                    <span className="text-[11.5px] font-medium text-forest">
                      Wholesale rates apply automatically
                    </span>
                  </div>

                  <div className="divide-y divide-hairline max-h-[340px] overflow-y-auto pr-1">
                    {pricing.lines.map(({ cartItem, product, line }, idx) => {
                      const outOfStock = product ? isProductOutOfStock(product) : false;
                      const bulkMin = product?.wholesaleMinCartons;
                      const isWholesale = line?.tierApplied === 'wholesale';

                      return (
                        <div key={`${cartItem.productId}-${idx}`} className="py-3 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-medium text-[13.5px] text-ink truncate">
                                {cartItem.name}
                              </p>
                              <p className="text-[11.5px] text-ink-secondary">
                                {product?.packaging || cartItem.unit}
                              </p>
                              {isWholesale && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-forest bg-sage/60 px-1.5 py-0.5 rounded mt-1">
                                  <CheckCircle2 className="w-3 h-3" />
                                  Wholesale discount applied
                                </span>
                              )}
                              {!isWholesale && bulkMin && bulkMin > 0 && cartItem.qty < bulkMin && (
                                <p className="text-[11px] text-ink-muted mt-0.5">
                                  Add {bulkMin - cartItem.qty} more carton{bulkMin - cartItem.qty === 1 ? '' : 's'} for wholesale pricing
                                </p>
                              )}
                              {outOfStock && (
                                <p className="text-[11px] font-semibold text-red-700 mt-1">
                                  Out of stock — remove to continue
                                </p>
                              )}
                            </div>
                            <div className="text-right shrink-0">
                              <p className="font-semibold text-[13.5px] text-ink tabular-nums">
                                {line && line.lineTotal !== null
                                  ? formatMoney(line.lineTotal, currency)
                                  : 'Quote'}
                              </p>
                              <button
                                type="button"
                                onClick={() => removeCartItem(idx)}
                                className="text-[11px] text-ink-secondary hover:text-red-700 inline-flex items-center gap-0.5 mt-0.5 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                Remove
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="text-[11.5px] text-ink-secondary">Cartons</span>
                            <div className="inline-flex items-center border border-hairline rounded bg-offwhite">
                              <button
                                type="button"
                                onClick={() => updateCartQty(idx, Math.max(1, cartItem.qty - 1))}
                                className="px-2 py-0.5 text-ink-secondary hover:text-ink cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <input
                                type="number"
                                min={1}
                                value={cartItem.qty}
                                onChange={(e) =>
                                  updateCartQty(
                                    idx,
                                    Math.max(1, Math.floor(Number(e.target.value)) || 1)
                                  )
                                }
                                className="w-12 text-center text-[12px] font-semibold bg-white border-x border-hairline py-0.5 tabular-nums focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => updateCartQty(idx, cartItem.qty + 1)}
                                className="px-2 py-0.5 text-ink-secondary hover:text-ink cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="border-t border-hairline pt-3.5 space-y-2">
                    <div className="flex items-center justify-between text-[13px] text-ink-secondary">
                      <span>Total Cartons</span>
                      <span className="font-semibold text-ink tabular-nums">
                        {cart.reduce((s, c) => s + Math.max(1, Number(c.qty) || 1), 0)} cartons
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[15.5px] font-semibold text-ink pt-1">
                      <span>Estimated Total</span>
                      <span className="text-forest tabular-nums">{pricing.displayTotal}</span>
                    </div>
                  </div>

                  {/* Payment Option */}
                  {paystackReadyForOrder && (
                    <div className="border border-forest/25 bg-sage/25 rounded p-3.5 space-y-2">
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={payNowOnline}
                          onChange={(e) => setPayNowOnline(e.target.checked)}
                          className="mt-0.5 accent-forest"
                        />
                        <div className="text-[12.5px]">
                          <p className="font-semibold text-ink flex items-center gap-1.5">
                            <CreditCard className="w-3.5 h-3.5 text-forest" />
                            Pay immediately via Paystack (MoMo, Card, Bank)
                          </p>
                          <p className="text-ink-secondary mt-0.5">
                            Uncheck to place the order first and pay later from your emailed tracking link.
                          </p>
                        </div>
                      </label>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || outOfStockItems.length > 0}
                    className="w-full bg-forest hover:bg-forest-dark text-white font-semibold text-[14px] py-3 px-4 rounded transition-colors shadow-xs inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Processing Order...</span>
                      </>
                    ) : paystackReadyForOrder && payNowOnline ? (
                      <>
                        <CreditCard className="w-4 h-4" />
                        <span>Place Order &amp; Pay {pricing.displayTotal}</span>
                      </>
                    ) : (
                      <>
                        <span>Place Order &amp; Get Tracking Code</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <div className="flex items-start gap-2 text-[11.5px] text-ink-secondary pt-1">
                    <ShieldCheck className="w-4 h-4 text-forest shrink-0 mt-0.5" />
                    <span>
                      Your unique tracking code is sent immediately to your email — track delivery milestones and download receipts without logging in.
                    </span>
                  </div>
                </div>

                <div className="bg-white border border-hairline rounded p-4 text-[12.5px] text-ink-secondary flex items-start gap-2.5">
                  <Building2 className="w-4 h-4 text-forest shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-ink">Ordering for a corporate or export company?</strong>{' '}
                    <Link href="/login?redirect=/portal/checkout" className="text-forest font-medium hover:underline">
                      Sign in
                    </Link>{' '}
                    or{' '}
                    <Link href="/register" className="text-forest font-medium hover:underline">
                      register a company account
                    </Link>{' '}
                    for PO uploads, saved branches, and ocean container shipping.
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
