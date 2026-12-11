'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { PublicHeader } from '@/components/public/PublicHeader';
import { PublicFooter } from '@/components/public/PublicFooter';
import { Badge } from '@/components/ui/Badge';
import { MilestoneStepper } from '@/components/tracking/MilestoneStepper';
import { TrackingTimeline } from '@/components/tracking/TrackingTimeline';
import { LogisticsCard } from '@/components/tracking/LogisticsCard';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/pricing';
import { resolveOrderFulfillment } from '@/lib/buyer-capabilities';
import { Order, PublicTrackedOrder } from '@/types';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  Loader2,
  Package,
  RefreshCw,
  Thermometer,
  UserPlus,
} from 'lucide-react';

export default function PublicTrackDetailPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const rawCode = decodeURIComponent(String(params?.code || '')).trim().toUpperCase();
  const justPlaced = searchParams.get('placed') === '1';
  const paystackRefParam = searchParams.get('paystack_ref') || searchParams.get('reference') || '';

  const { showToast } = useToast();
  const [order, setOrder] = useState<PublicTrackedOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [paying, setPaying] = useState(false);
  const [verifyingPaystack, setVerifyingPaystack] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const verifiedRefOnce = useRef<string | null>(null);

  const loadOrder = useCallback(async (isManual = false) => {
    if (!rawCode) return;
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const data = await api.publicCommerce.trackByCode(rawCode);
      setOrder(data);
      if (isManual) showToast('Tracking status refreshed.');
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'No order found for this tracking code.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [rawCode, showToast]);

  useEffect(() => {
    void loadOrder(false);
  }, [loadOrder]);

  // Verify Paystack redirect callback automatically when ?paystack_ref= or ?reference= is present
  useEffect(() => {
    if (!rawCode || !paystackRefParam || verifiedRefOnce.current === paystackRefParam) return;
    verifiedRefOnce.current = paystackRefParam;
    setVerifyingPaystack(true);

    api.publicCommerce
      .verifyPaystack(rawCode, paystackRefParam)
      .then((res) => {
        if (res.order) {
          setOrder(res.order);
        }
        if (res.verified) {
          showToast(`Payment confirmed! Order payment status: ${res.order.paymentStatus}.`);
        } else {
          showToast(
            `Payment status: ${res.status}. If you just completed MoMo approval, tap Refresh in a moment.`,
            'error'
          );
        }
      })
      .catch((err: unknown) => {
        showToast(
          err instanceof Error ? err.message : 'Could not verify Paystack payment.',
          'error'
        );
      })
      .finally(() => {
        setVerifyingPaystack(false);
        if (typeof window !== 'undefined') {
          window.history.replaceState({}, '', window.location.pathname);
        }
      });
  }, [rawCode, paystackRefParam, showToast]);

  const handleCopyCode = async () => {
    if (!order?.trackingCode) return;
    try {
      await navigator.clipboard.writeText(order.trackingCode);
      setCopied(true);
      showToast('Tracking code copied to clipboard.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Copy failed — please select and copy the code manually.', 'error');
    }
  };

  const handlePayOnline = async () => {
    if (!order || paying) return;
    setPaying(true);
    try {
      const callbackUrl = `${window.location.origin}/track/${encodeURIComponent(order.trackingCode)}`;
      const res = await api.publicCommerce.initializePaystack(order.trackingCode, callbackUrl);
      if (res.authorizationUrl && res.authorizationUrl.startsWith('https://')) {
        window.location.href = res.authorizationUrl;
        return;
      }
      showToast('Unable to launch Paystack checkout.', 'error');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to start payment.', 'error');
    } finally {
      setPaying(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!order || downloadingPdf) return;
    setDownloadingPdf(true);
    try {
      const docType = order.paymentStatus === 'Paid in Full' ? 'invoice' : 'proforma';
      await api.publicCommerce.downloadPdf(order.trackingCode, docType);
      showToast('Order PDF downloaded.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to download PDF.', 'error');
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Build lightweight Order shape for shared tracking components
  const pseudoOrder: Order | null = order
    ? {
        id: order.orderId,
        buyerId: '',
        isGuest: order.isGuest,
        trackingCode: order.trackingCode,
        buyerCompany: order.buyerCompany,
        buyerAccountType: order.buyerAccountType,
        contactName: order.contactName,
        product: order.lineItems.map((l) => l.productName).join(' + ') || 'Order Items',
        quantity: `${order.lineItems.reduce((s, l) => s + l.cartons, 0)} Cartons`,
        orderDate: order.orderDate,
        destination: order.destination,
        country: order.country,
        incoterm: order.incoterm,
        marketType: order.marketType,
        currency: order.currency,
        region: order.region,
        city: order.city,
        deliveryMethod: order.deliveryMethod,
        statusLabel: order.statusLabel,
        milestoneIndex: order.milestoneIndex,
        paymentStatus: order.paymentStatus,
        orderTotal: order.orderTotal,
        amountPaid: order.amountPaid,
        balance: order.balance,
        subtotalAmount: order.subtotalAmount,
        totalAmount: order.totalAmount,
        paidAmount: order.paidAmount,
        balanceAmount: order.balanceAmount,
        paymentRef: order.paymentRef,
        paymentDate: order.paymentDate,
        paymentMethodUsed: order.paymentMethodUsed,
        lineItems: order.lineItems,
        logistics: order.logistics,
        timeline: order.timeline,
      }
    : null;

  const fulfillment = pseudoOrder ? resolveOrderFulfillment(pseudoOrder, null) : null;

  return (
    <div className="min-h-screen bg-offwhite text-ink flex flex-col">
      <PublicHeader />

      <main className="flex-1 pt-28 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1040px] mx-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/track"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-forest hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Track Another Order</span>
            </Link>
            {order && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void loadOrder(true)}
                  disabled={refreshing}
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-medium bg-white border border-hairline hover:bg-offwhite px-3 py-1.5 rounded transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={downloadingPdf}
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-medium bg-white border border-hairline hover:bg-offwhite px-3 py-1.5 rounded transition-colors cursor-pointer"
                >
                  {downloadingPdf ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5 text-forest" />
                  )}
                  <span>
                    {order.paymentStatus === 'Paid in Full' ? 'Download Receipt PDF' : 'Download Proforma PDF'}
                  </span>
                </button>
              </div>
            )}
          </div>

          {verifyingPaystack && (
            <div className="bg-sage/40 border border-forest/20 rounded p-4 flex items-center gap-3 text-[13.5px] text-forest">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>Verifying your Paystack payment confirmation...</span>
            </div>
          )}

          {loading ? (
            <div className="bg-white border border-hairline rounded p-12 text-center shadow-2xs">
              <Loader2 className="w-7 h-7 animate-spin text-forest mx-auto mb-3" />
              <p className="text-[14px] text-ink-secondary">
                Loading live status for tracking code <strong className="font-mono text-ink">{rawCode}</strong>...
              </p>
            </div>
          ) : error || !order || !pseudoOrder || !fulfillment ? (
            <div className="bg-white border border-hairline rounded p-10 text-center max-w-[520px] mx-auto shadow-2xs space-y-3">
              <AlertCircle className="w-8 h-8 text-red-600 mx-auto" />
              <h1 className="font-heading font-semibold text-[20px] text-ink">
                Order Not Found
              </h1>
              <p className="text-[13.5px] text-ink-secondary">{error || 'Invalid tracking code.'}</p>
              <div className="pt-2">
                <Link
                  href="/track"
                  className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13px] font-medium px-5 py-2 rounded"
                >
                  Try Another Code
                </Link>
              </div>
            </div>
          ) : (
            <>
              {justPlaced && (
                <div className="bg-emerald-50 border border-emerald-200 rounded p-4 sm:p-5 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="text-[13.5px] text-emerald-950 space-y-1">
                    <p className="font-semibold">
                      Order {order.orderId} confirmed! We&apos;ve emailed your tracking code to {order.maskedEmail || 'your inbox'}.
                    </p>
                    <p className="text-emerald-900/80 text-[12.5px]">
                      Save or bookmark this page anytime — your tracking code is{' '}
                      <strong className="font-mono">{order.trackingCode}</strong>.
                    </p>
                  </div>
                </div>
              )}

              {/* Header Summary Card */}
              <div className="bg-white border border-hairline rounded p-5 sm:p-6 shadow-2xs space-y-5">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="font-heading font-semibold text-[22px] sm:text-[26px] text-ink">
                        Order {order.orderId}
                      </h1>
                      <Badge status={order.statusLabel} />
                      <Badge status={order.paymentStatus} />
                    </div>
                    <p className="text-[13px] text-ink-secondary">
                      Placed on <strong className="text-ink">{order.orderDate}</strong> &middot;{' '}
                      {order.destination} ({order.country}) &middot; {order.deliveryMethod}
                    </p>
                  </div>

                  {/* Copyable Tracking Code Pill */}
                  <div className="bg-offwhite border border-hairline rounded px-3.5 py-2.5 flex items-center justify-between gap-3 shrink-0">
                    <div>
                      <p className="text-[10.5px] uppercase tracking-wider font-semibold text-ink-secondary">
                        Tracking Code
                      </p>
                      <p className="font-mono font-semibold text-[15px] text-forest tracking-wider">
                        {order.trackingCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="p-2 rounded bg-white border border-hairline hover:border-forest text-ink-secondary hover:text-forest transition-colors cursor-pointer"
                      aria-label="Copy tracking code"
                    >
                      {copied ? <Check className="w-4 h-4 text-forest" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Pay Online CTA if eligible */}
                {order.paystackEligible && (
                  <div className="bg-sage/35 border border-forest/25 rounded p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-[14px] text-ink">
                        Balance Due: <span className="text-forest tabular-nums">{order.balance}</span>
                      </p>
                      <p className="text-[12.5px] text-ink-secondary">
                        Pay securely via Mobile Money (MTN, Telecel, AirtelTigo), Card, or Bank Transfer.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handlePayOnline}
                      disabled={paying}
                      className="inline-flex items-center justify-center gap-2 bg-forest hover:bg-forest-dark text-white font-semibold text-[13.5px] px-5 py-2.5 rounded transition-colors shadow-xs disabled:opacity-60 cursor-pointer shrink-0"
                    >
                      {paying ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CreditCard className="w-4 h-4" />
                      )}
                      <span>{paying ? 'Launching Paystack...' : `Pay ${order.balance} Now`}</span>
                    </button>
                  </div>
                )}

                {/* Milestone Stepper */}
                <div className="pt-2 border-t border-hairline">
                  <MilestoneStepper
                    currentIndex={order.milestoneIndex}
                    statusLabel={order.statusLabel}
                    marketType={order.marketType}
                    profile={fulfillment}
                  />
                </div>
              </div>

              {/* Body Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 space-y-6">
                  {/* Live Timeline */}
                  <div className="bg-white border border-hairline rounded p-5 sm:p-6 shadow-2xs">
                    <h2 className="font-heading font-semibold text-[16px] text-ink mb-4">
                      Fulfillment &amp; Delivery Timeline
                    </h2>
                    <TrackingTimeline
                      timeline={order.timeline}
                      profile={fulfillment}
                      destination={order.destination}
                      statusLabel={order.statusLabel}
                    />
                  </div>

                  {/* Line Items */}
                  {order.lineItems.length > 0 && (
                    <div className="bg-white border border-hairline rounded p-5 sm:p-6 shadow-2xs space-y-3">
                      <h2 className="font-heading font-semibold text-[16px] text-ink flex items-center gap-2">
                        <Package className="w-4 h-4 text-forest" />
                        <span>Order Items</span>
                      </h2>
                      <div className="divide-y divide-hairline">
                        {order.lineItems.map((item, idx) => (
                          <div key={`${item.productId}-${idx}`} className="py-3 flex items-center justify-between gap-3 text-[13px]">
                            <div className="min-w-0">
                              <p className="font-medium text-ink">{item.productName}</p>
                              <p className="text-[12px] text-ink-secondary">
                                {item.cartons} carton{item.cartons === 1 ? '' : 's'} &middot; {item.packaging}
                                {item.tierApplied === 'wholesale' && (
                                  <span className="ml-2 text-forest font-semibold">Wholesale rate</span>
                                )}
                              </p>
                            </div>
                            <span className="font-semibold text-ink tabular-nums shrink-0">
                              {item.lineTotal !== null
                                ? formatMoney(item.lineTotal, order.currency)
                                : 'Quote'}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="border-t border-hairline pt-3 space-y-1.5 text-[13px]">
                        <div className="flex justify-between">
                          <span className="text-ink-secondary">Order Total</span>
                          <span className="font-semibold text-ink tabular-nums">{order.orderTotal}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-ink-secondary">Amount Paid</span>
                          <span className="font-medium text-forest tabular-nums">{order.amountPaid}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-ink-secondary">Balance</span>
                          <span className="font-semibold text-ink tabular-nums">{order.balance}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Column: Logistics, Telemetry & Optional Account Claim */}
                <div className="lg:col-span-5 space-y-6">
                  <LogisticsCard
                    logistics={order.logistics}
                    marketType={order.marketType}
                    profile={fulfillment}
                    deliveryMethod={order.deliveryMethod}
                    destination={order.destination}
                  />

                  {order.telemetry.length > 0 && (
                    <div className="bg-white border border-hairline rounded p-5 shadow-2xs space-y-3">
                      <h3 className="font-heading font-semibold text-[15px] text-ink flex items-center gap-2">
                        <Thermometer className="w-4 h-4 text-forest" />
                        <span>Cold-Chain Telemetry</span>
                      </h3>
                      {order.telemetry.map((t) => (
                        <div
                          key={t.id}
                          className="p-3 rounded bg-offwhite border border-hairline text-[12.5px] space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-ink">{t.id}</span>
                            <span className="font-mono font-semibold text-forest">{t.reeferTemp}</span>
                          </div>
                          <p className="text-ink-secondary">
                            {t.carrier} &middot; {t.route}
                          </p>
                          <p className="text-[11.5px] text-ink-muted">
                            {t.status} &middot; Updated {t.timestamp}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Recipient (Privacy Masked) */}
                  <div className="bg-white border border-hairline rounded p-5 shadow-2xs space-y-2 text-[13px]">
                    <h3 className="font-heading font-semibold text-[15px] text-ink mb-2">
                      Recipient Details
                    </h3>
                    <div className="flex justify-between gap-2">
                      <span className="text-ink-secondary">Recipient</span>
                      <span className="font-medium text-ink text-right">{order.contactName || order.buyerCompany}</span>
                    </div>
                    {order.maskedEmail && (
                      <div className="flex justify-between gap-2">
                        <span className="text-ink-secondary">Email</span>
                        <span className="font-mono text-[12px] text-ink">{order.maskedEmail}</span>
                      </div>
                    )}
                    {order.maskedPhone && (
                      <div className="flex justify-between gap-2">
                        <span className="text-ink-secondary">Phone</span>
                        <span className="font-mono text-[12px] text-ink">{order.maskedPhone}</span>
                      </div>
                    )}
                    <div className="flex justify-between gap-2">
                      <span className="text-ink-secondary">Destination</span>
                      <span className="font-medium text-ink text-right">{order.destination}</span>
                    </div>
                  </div>

                  {order.isGuest && (
                    <div className="bg-white border border-forest/20 rounded p-5 shadow-2xs space-y-2.5">
                      <p className="font-heading font-semibold text-[14.5px] text-ink flex items-center gap-2">
                        <UserPlus className="w-4 h-4 text-forest" />
                        <span>Want to save your order history?</span>
                      </p>
                      <p className="text-[12.5px] text-ink-secondary leading-relaxed">
                        Create a free account with the same email address anytime and this order will automatically appear in your dashboard.
                      </p>
                      <Link
                        href="/register"
                        className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-forest hover:underline"
                      >
                        Create Account (Optional) &rarr;
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
