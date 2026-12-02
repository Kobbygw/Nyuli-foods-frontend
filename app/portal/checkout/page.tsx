'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import {
  Trash2,
  Upload,
  ArrowRight,
  ShoppingCart,
  Loader2,
  MapPin,
  Globe,
  Truck,
  Building2,
  Smartphone,
  CreditCard,
  FileText,
  Clock,
} from 'lucide-react';
import {
  PORTS_OF_DESTINATION,
  INCOTERMS,
  GHANA_REGIONS,
  GHANA_MAJOR_CITIES,
  DOMESTIC_DELIVERY_METHODS,
  PAYMENT_METHODS_DOMESTIC,
} from '@/lib/constants';
import { MarketType } from '@/types';

export default function CheckoutPage() {
  const router = useRouter();
  const {
    cart,
    updateCartQty,
    removeCartItem,
    submitOrder,
    user,
    buyers,
    deliveryMethods,
    syncFromBackend,
  } = usePlatformStore();
  const { showToast } = useToast();

  const currentBuyer = buyers.find((b) => b.id === user.buyerId || b.email === user.email);
  const isIndividual = currentBuyer?.accountType === 'individual';

  const activeDomesticMethods = deliveryMethods.filter(
    (m) => m.marketType === 'domestic' && m.isActive
  );
  const activeExportMethods = deliveryMethods.filter(
    (m) => m.marketType === 'international' && m.isActive
  );

  // Market mode: initialize from buyer profile (domestic for Ghana, international otherwise)
  const [marketType, setMarketType] = useState<MarketType>(
    !currentBuyer || currentBuyer.buyerType === 'domestic' || currentBuyer.country === 'Ghana'
      ? 'domestic'
      : 'international'
  );

  const [company, setCompany] = useState(user.company || currentBuyer?.company || '');
  const [contactName, setContactName] = useState(user.name || currentBuyer?.contact || '');
  const [phone, setPhone] = useState(currentBuyer?.phone || '');

  // Domestic delivery state
  const [region, setRegion] = useState<string>(currentBuyer?.region || 'Greater Accra');
  const [city, setCity] = useState<string>(currentBuyer?.city || 'Accra');
  const [digitalAddress, setDigitalAddress] = useState<string>(
    currentBuyer?.digitalAddress || ''
  );
  const [deliveryMethod, setDeliveryMethod] = useState<string>(
    activeDomesticMethods[0]?.name || DOMESTIC_DELIVERY_METHODS[0]
  );
  const [domesticPayMethod, setDomesticPayMethod] = useState<string>(
    PAYMENT_METHODS_DOMESTIC[0]
  );

  // International export state
  const [country, setCountry] = useState(
    currentBuyer?.country && currentBuyer.country !== 'Ghana'
      ? currentBuyer.country
      : 'Netherlands'
  );
  const [port, setPort] = useState<string>(
    currentBuyer?.port && currentBuyer.port !== 'Accra Cold Depot Hub'
      ? currentBuyer.port
      : PORTS_OF_DESTINATION[0]
  );
  const [incoterm, setIncoterm] = useState<string>(INCOTERMS[0] || 'CIF Port of Rotterdam');
  const [address, setAddress] = useState('');
  const [payMethod, setPayMethod] = useState<'PO' | 'Online'>('PO');

  const [notes, setNotes] = useState('');
  const [poFile, setPoFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    syncFromBackend();
  }, [syncFromBackend]);

  // Synchronize buyer profile defaults when loaded
  useEffect(() => {
    if (currentBuyer) {
      if (currentBuyer.company && !company) setCompany(currentBuyer.company);
      if (currentBuyer.contact && !contactName) setContactName(currentBuyer.contact);
      if (currentBuyer.phone && !phone) setPhone(currentBuyer.phone);
      if (currentBuyer.buyerType) setMarketType(currentBuyer.buyerType);
      if (currentBuyer.region) setRegion(currentBuyer.region);
      if (currentBuyer.city) setCity(currentBuyer.city);
      if (currentBuyer.digitalAddress) setDigitalAddress(currentBuyer.digitalAddress);
      if (currentBuyer.country && currentBuyer.country !== 'Ghana') {
        setCountry(currentBuyer.country);
      }
      if (currentBuyer.port && currentBuyer.port !== 'Accra Cold Depot Hub') {
        setPort(currentBuyer.port);
      }
    } else if (user?.company && !company) {
      setCompany(user.company);
    }
  }, [currentBuyer, user]);

  const totalCartons = cart.reduce((s, i) => s + Number(i.qty), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      showToast('Your order cart is empty.', 'error');
      return;
    }

    setLoading(true);
    try {
      const activeBuyerId = currentBuyer?.id || user.buyerId || '';
      const activeCompany =
        company || currentBuyer?.company || user.company || user.name || user.email;
      const activeContact = contactName || user.name || currentBuyer?.contact || user.email;

      const destinationStr =
        marketType === 'domestic' ? `${city.trim()}, ${region} Region` : port;

      const destinationCountry = marketType === 'domestic' ? 'Ghana' : country;

      const incotermStr =
        marketType === 'domestic'
          ? deliveryMethod
          : incoterm || (port ? `CIF ${port}` : 'CIF Port of Rotterdam');

      const order = await submitOrder({
        buyerId: activeBuyerId,
        buyerCompany: activeCompany,
        contactName: activeContact,
        destination: destinationStr,
        country: destinationCountry,
        incoterm: incotermStr,
        shippingNotes: notes,
        marketType,
        currency: marketType === 'domestic' ? 'GHS' : 'USD',
        region: marketType === 'domestic' ? region : undefined,
        city: marketType === 'domestic' ? city.trim() : undefined,
        digitalAddress: marketType === 'domestic' ? digitalAddress.trim() : undefined,
        deliveryMethod: marketType === 'domestic' ? deliveryMethod : undefined,
      });

      // If buyer attached an official Purchase Order file, upload & link it to the order
      if (poFile && marketType === 'international' && payMethod === 'PO') {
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
            'Order submitted, but the PO attachment could not be uploaded. You can share it with our desk by email.',
            'error'
          );
        }
      }

      showToast(
        marketType === 'domestic'
          ? `Domestic Order ${order.id} submitted for road dispatch.`
          : `Consignment ${order.id} submitted to NYULI Export Desk.`
      );
      router.push(`/portal/order-confirmation/${order.id}`);
    } catch (err: any) {
      console.error('Order checkout error:', err);
      showToast(err?.message || 'Failed to submit order. Please try again.', 'error');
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
          Explore our available agricultural produce and configure carton volumes to prepare your order.
        </p>
        <Link
          href="/portal/catalog"
          className="bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-5 py-2.5 rounded transition-colors inline-block shadow-xs"
        >
          Browse Product Catalog
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Line Items, Shipping, Payment */}
      <div className="lg:col-span-8 space-y-6">
        {/* Market Delivery Switcher Bar */}
        <div className="bg-white border border-hairline rounded p-4 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <div>
              <h2 className="font-heading font-semibold text-[16px] text-ink">
                Order Fulfillment Channel
              </h2>
              <p className="text-[12.5px] text-ink-secondary">
                Select whether this order is for local Ghana cold-chain delivery or international ocean export.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 p-1 bg-surface-muted rounded-lg border border-border">
            <button
              type="button"
              onClick={() => setMarketType('domestic')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded text-[13px] font-medium transition-all ${
                marketType === 'domestic'
                  ? 'bg-white text-forest shadow-sm border border-forest/20'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <MapPin className="w-4 h-4 text-forest" />
              <span>Ghana Domestic Delivery</span>
            </button>

            <button
              type="button"
              onClick={() => setMarketType('international')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded text-[13px] font-medium transition-all ${
                marketType === 'international'
                  ? 'bg-white text-forest shadow-sm border border-forest/20'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <Globe className="w-4 h-4 text-forest" />
              <span>International Ocean Freight</span>
            </button>
          </div>
        </div>

        {/* 1. Order Items */}
        <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs">
          <div className="px-6 py-4 border-b border-hairline flex items-center justify-between">
            <h3 className="font-heading font-semibold text-[16px] text-ink">
              1. Selected Produce Items
            </h3>
            <span className="text-[12.5px] text-ink-secondary">
              {cart.length} produce line(s)
            </span>
          </div>

          <div className="divide-y divide-hairline">
            {cart.map((item, idx) => (
              <div
                key={item.productId}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <p className="font-semibold text-[14.5px] text-ink">{item.name}</p>
                  <p className="text-[12.5px] text-ink-secondary">
                    Packaging: {item.unit} · {item.priceLabel}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-[12.5px] text-ink-secondary">Cartons:</span>
                    <input
                      type="number"
                      min={isIndividual ? 1 : 5}
                      step={isIndividual ? 1 : 5}
                      value={item.qty}
                      onChange={(e) => updateCartQty(idx, Number(e.target.value))}
                      className="input-field w-24 text-center tabular-nums font-semibold"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeCartItem(idx)}
                    className="p-1.5 text-red-700 hover:bg-red-50 rounded transition-colors"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Logistics & Delivery Destination */}
        <div className="bg-white border border-hairline rounded p-6 space-y-4 shadow-2xs">
          <div className="flex items-center justify-between border-b border-hairline pb-3">
            <h3 className="font-heading font-semibold text-[16px] text-ink flex items-center gap-2">
              {marketType === 'domestic' ? (
                <>
                  <Truck className="w-4 h-4 text-forest" />
                  <span>2. Ghana Cold-Chain Delivery Destination</span>
                </>
              ) : (
                <>
                  <Globe className="w-4 h-4 text-forest" />
                  <span>2. International Maritime Destination</span>
                </>
              )}
            </h3>
            <span className="text-[11.5px] font-semibold uppercase tracking-wider text-forest bg-sage/60 px-2 py-0.5 rounded">
              {marketType === 'domestic' ? 'Ghana Domestic' : 'Export Ocean Freight'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                {isIndividual
                  ? 'Recipient / Account Name *'
                  : marketType === 'domestic'
                  ? 'Business / Establishment Name *'
                  : 'Company Name *'}
              </label>
              <input
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder={marketType === 'domestic' ? 'e.g. Accra Harvest Kitchen' : 'Buyer corporate entity'}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Contact Person *
              </label>
              <input
                type="text"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Receiving officer full name"
                className="input-field"
              />
            </div>
          </div>

          {/* Domestic Specific Address Section */}
          {marketType === 'domestic' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    Ghana Region *
                  </label>
                  <select
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="input-field cursor-pointer"
                  >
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
                    placeholder="e.g. Accra, Tema, Kumasi"
                    className="input-field"
                    list="checkout-cities"
                  />
                  <datalist id="checkout-cities">
                    {GHANA_MAJOR_CITIES.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    GhanaPost Digital Address / GPS
                  </label>
                  <input
                    type="text"
                    value={digitalAddress}
                    onChange={(e) => setDigitalAddress(e.target.value)}
                    placeholder="e.g. GA-183-9024"
                    className="input-field font-mono text-[13px]"
                  />
                </div>

                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    Fulfillment Delivery Method *
                  </label>
                  <select
                    value={deliveryMethod}
                    onChange={(e) => setDeliveryMethod(e.target.value)}
                    className="input-field cursor-pointer"
                  >
                    {activeDomesticMethods.length > 0
                      ? activeDomesticMethods.map((m) => (
                          <option key={m.id} value={m.name}>
                            {m.name} {m.feeStructure ? `(${m.feeStructure})` : ''}
                          </option>
                        ))
                      : DOMESTIC_DELIVERY_METHODS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                  </select>

                  {/* Dynamic delivery details preview */}
                  {activeDomesticMethods.find((m) => m.name === deliveryMethod) && (
                    <div className="mt-1.5 p-2 bg-sage/35 border border-sage-dark/40 rounded text-[11.5px] text-ink-secondary">
                      <div className="flex items-center gap-1.5 font-medium text-forest">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>Transit Window: {activeDomesticMethods.find((m) => m.name === deliveryMethod)?.estimatedWindow || '24–48 Hours'}</span>
                      </div>
                      <p className="mt-0.5 text-ink leading-snug">
                        {activeDomesticMethods.find((m) => m.name === deliveryMethod)?.description}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Street Address &amp; Delivery Landmarks
                </label>
                <input
                  type="text"
                  placeholder="e.g. Off Spintex Road, near Shell Station, Warehouse Gate 2"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="input-field"
                />
              </div>
            </>
          ) : (
            /* International Specific Port Section */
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
                    Incoterms 2020 &amp; Ocean / Air Logistics Route
                  </label>
                  <select
                    value={incoterm}
                    onChange={(e) => setIncoterm(e.target.value)}
                    className="input-field cursor-pointer"
                  >
                    {activeExportMethods.length > 0
                      ? activeExportMethods.map((m) => (
                          <option key={m.id} value={m.name}>
                            {m.name} {m.feeStructure ? `[${m.feeStructure}]` : ''}
                          </option>
                        ))
                      : INCOTERMS.map((inc) => (
                          <option key={inc} value={inc}>
                            {inc}
                          </option>
                        ))}
                  </select>

                  {/* Dynamic export corridor details preview */}
                  {activeExportMethods.find((m) => m.name === incoterm) && (
                    <div className="mt-1.5 p-2 bg-sage/35 border border-sage-dark/40 rounded text-[11.5px] text-ink-secondary">
                      <div className="flex items-center gap-1.5 font-medium text-forest">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>Transit Window: {activeExportMethods.find((m) => m.name === incoterm)?.estimatedWindow || '18–24 Days Sea Transit'}</span>
                      </div>
                      <p className="mt-0.5 text-ink leading-snug">
                        {activeExportMethods.find((m) => m.name === incoterm)?.description}
                      </p>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    Cold Storage Terminal Address (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Warehouse / terminal address"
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
              Custom Handling or Cold-Chain Instructions
            </label>
            <textarea
              rows={2}
              placeholder={
                marketType === 'domestic'
                  ? 'Delivery timing preference (e.g. morning delivery before 10 AM), receiving contact, temperature logging requirements...'
                  : 'Preferred ocean shipping line (e.g. Maersk), palletization specifications, carton markings, phytosanitary requirements...'
              }
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input-field"
            />
          </div>
        </div>

        {/* 3. Payment Method */}
        <div className="bg-white border border-hairline rounded p-6 space-y-4 shadow-2xs">
          <h3 className="font-heading font-semibold text-[16px] text-ink">
            3. Payment Method &amp; Commercial Terms
          </h3>

          {marketType === 'domestic' ? (
            <div className="space-y-3">
              {PAYMENT_METHODS_DOMESTIC.map((method) => {
                const isSelected = domesticPayMethod === method;
                return (
                  <label
                    key={method}
                    className={`border rounded-lg p-4 cursor-pointer flex items-start gap-3 transition-colors ${
                      isSelected ? 'border-forest bg-sage/35' : 'border-hairline hover:bg-offwhite/50'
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
                      <div className="flex items-center gap-2">
                        {method.includes('Mobile Money') && <Smartphone className="w-4 h-4 text-forest" />}
                        {method.includes('Bank') && <CreditCard className="w-4 h-4 text-forest" />}
                        {method.includes('Proforma') && <FileText className="w-4 h-4 text-forest" />}
                        <p className="text-[13.5px] font-semibold text-ink">{method}</p>
                      </div>
                      <p className="text-[12px] text-ink-secondary mt-0.5">
                        {method.includes('Mobile Money')
                          ? 'Instant payment settlement via MTN MoMo or Telecel Cash merchant code upon order dispatch.'
                          : method.includes('Bank')
                          ? 'Direct transfer via GhIPSS Instant Pay / NIB / Ecobank settlement accounts in GHS.'
                          : 'Official VAT commercial invoice issued for 7-day institutional payment terms.'}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label
                className={`border rounded p-4 cursor-pointer flex items-start gap-3 transition-colors ${
                  payMethod === 'PO' ? 'border-forest bg-sage/35' : 'border-hairline'
                }`}
              >
                <input
                  type="radio"
                  name="payMethod"
                  value="PO"
                  checked={payMethod === 'PO'}
                  onChange={() => setPayMethod('PO')}
                  className="mt-1 accent-forest"
                />
                <div>
                  <p className="text-[14px] font-semibold text-ink">Submit Purchase Order</p>
                  <p className="text-[12.5px] text-ink-secondary mt-0.5">
                    Upload an official buyer PO. NYULI Foods will issue a binding commercial Proforma Invoice.
                  </p>
                </div>
              </label>

              <label
                className={`border rounded p-4 cursor-pointer flex items-start gap-3 transition-colors ${
                  payMethod === 'Online' ? 'border-forest bg-sage/35' : 'border-hairline'
                }`}
              >
                <input
                  type="radio"
                  name="payMethod"
                  value="Online"
                  checked={payMethod === 'Online'}
                  onChange={() => setPayMethod('Online')}
                  className="mt-1 accent-forest"
                />
                <div>
                  <p className="text-[14px] font-semibold text-ink">Bank Wire on Proforma</p>
                  <p className="text-[12.5px] text-ink-secondary mt-0.5">
                    50% deposit upon proforma acceptance; balance upon ocean Bill of Lading issuance.
                  </p>
                </div>
              </label>
            </div>
          )}

          {payMethod === 'PO' && marketType === 'international' && (
            <div className="border border-dashed border-hairline bg-offwhite rounded p-4">
              <label className="block text-[12.5px] font-medium text-ink mb-1.5 flex items-center gap-1.5">
                <Upload className="w-4 h-4 text-forest" />
                <span>Upload Official Purchase Order (PDF / DOCX)</span>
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
            {marketType === 'domestic' ? 'Ghana Cedi (GHS)' : 'Export (USD)'}
          </span>
        </h3>

        <div className="text-[13px] space-y-2.5">
          <div className="flex justify-between">
            <span className="text-ink-secondary">Market Channel:</span>
            <span className="font-semibold text-ink">
              {marketType === 'domestic' ? 'Ghana Domestic' : 'International Export'}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-ink-secondary">Produce Lines:</span>
            <span className="font-medium text-ink">{cart.length} line(s)</span>
          </div>

          <div className="flex justify-between">
            <span className="text-ink-secondary">Total Volume:</span>
            <span className="font-semibold text-ink tabular-nums">{totalCartons} Cartons</span>
          </div>

          <div className="flex justify-between">
            <span className="text-ink-secondary">
              {marketType === 'domestic' ? 'Delivery Destination:' : 'Destination Port:'}
            </span>
            <span className="font-medium text-ink truncate max-w-[170px] text-right">
              {marketType === 'domestic' ? `${city}, ${region}` : port}
            </span>
          </div>

          <div className="flex justify-between">
            <span className="text-ink-secondary">
              {marketType === 'domestic' ? 'Logistics Route:' : 'Incoterm:'}
            </span>
            <span className="font-medium text-ink truncate max-w-[170px] text-right">
              {marketType === 'domestic' ? deliveryMethod : incoterm}
            </span>
          </div>

          <div className="flex justify-between border-t border-hairline pt-2.5">
            <span className="text-ink-secondary">Pricing &amp; Freight:</span>
            <span className="font-semibold text-forest">
              {marketType === 'domestic' ? 'Local Wholesale Tariff (GHS)' : 'Per Commercial Proforma (USD)'}
            </span>
          </div>
        </div>

        <p className="text-[12px] text-ink-secondary bg-offwhite border border-hairline rounded p-3 leading-relaxed">
          {marketType === 'domestic'
            ? 'Submitting logs your order directly with the NYULI cold-storage distribution depot in Accra/Techiman for automated road delivery dispatch and tracking.'
            : 'Submitting generates a permanent consignment tracking ID and alerts the NYULI Foods Export Operations Desk in Accra for proforma issuance.'}
        </p>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-forest hover:bg-forest-dark text-white text-[14px] font-medium py-3 rounded transition-colors disabled:opacity-60 flex items-center justify-center gap-2 shadow-xs"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Transmitting Order...</span>
            </>
          ) : (
            <>
              <span>
                {marketType === 'domestic'
                  ? 'Confirm Domestic Ghana Order'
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