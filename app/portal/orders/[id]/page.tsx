'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { api } from '@/lib/api';
import { Order, PaystackConfig, PaymentTransaction } from '@/types';
import { formatMoney } from '@/lib/pricing';
import { loadOrderItemsIntoCart } from '@/lib/utils';
import { resolveOrderFulfillment } from '@/lib/buyer-capabilities';
import { Badge } from '@/components/ui/Badge';
import { MilestoneStepper } from '@/components/tracking/MilestoneStepper';
import { TrackingTimeline } from '@/components/tracking/TrackingTimeline';
import { LogisticsCard } from '@/components/tracking/LogisticsCard';
import { OrderMessageThread } from '@/components/orders/OrderMessageThread';
import { ColdChainTelemetryPanel } from '@/components/orders/ColdChainTelemetryPanel';
import { CancelOrderModal } from '@/components/orders/CancelOrderModal';
import { useToast } from '@/components/ui/Toast';
import { usePageTitle } from '@/lib/usePageTitle';
import {
  ArrowLeft,
  Download,
  FileText,
  CreditCard,
  Loader2,
  RefreshCw,
  Upload,
  FileDown,
  Smartphone,
  CheckCircle2,
  ShieldCheck,
  RotateCcw,
  XCircle,
} from 'lucide-react';

export default function OrderTrackingPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  usePageTitle(id ? `Order ${id} Tracking` : 'Order Tracking');

  const { orders, buyers, products, user, documents, addToCartWithQty, cancelOrder, syncFromBackend } = usePlatformStore();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [fetchedOrder, setFetchedOrder] = useState<Order | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState<string | null>(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);

  // Payment proof form state
  const [showProofForm, setShowProofForm] = useState(false);
  const [proofRef, setProofRef] = useState('');
  const [proofAmount, setProofAmount] = useState('');
  const [proofDate, setProofDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [submittingProof, setSubmittingProof] = useState(false);

  // Paystack checkout & verification state
  const [paystackConfig, setPaystackConfig] = useState<PaystackConfig | null>(null);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [initiatingPaystack, setInitiatingPaystack] = useState(false);
  const [verifyingPaystack, setVerifyingPaystack] = useState(false);
  const [payMode, setPayMode] = useState<'full' | 'deposit'>('full');
  const [depositAmountInput, setDepositAmountInput] = useState('');
  const verifiedRefHandled = React.useRef<string | null>(null);

  useEffect(() => {
    api.payments
      .getPaystackConfig()
      .then((cfg) => setPaystackConfig(cfg))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!id) return;
    api.payments
      .listForOrder(id)
      .then((list) => setTransactions(list))
      .catch(() => {});
  }, [id]);

  // Verify Paystack redirect callback (?paystack_ref=...) automatically
  useEffect(() => {
    if (!id || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('paystack_ref') || params.get('reference') || params.get('trxref');
    if (!ref || verifiedRefHandled.current === ref) return;
    verifiedRefHandled.current = ref;

    setVerifyingPaystack(true);
    api.payments
      .verifyPaystack(ref)
      .then((res) => {
        if (res.order) {
          setFetchedOrder(res.order);
          usePlatformStore.setState((state) => ({
            orders: state.orders.map((o) => (o.id === res.order.id ? res.order : o)),
          }));
        }
        setTransactions((prev) => [
          res.transaction,
          ...prev.filter((t) => t.reference !== res.transaction.reference),
        ]);
        if (res.verified) {
          showToast(
            `Payment verified (${formatMoney(res.transaction.amountMajor, res.transaction.currency)}). Order status: ${res.order.paymentStatus}.`
          );
        } else {
          showToast(
            `Payment status: ${res.status}. If you completed MoMo approval, click Verify again in a moment.`,
            'error'
          );
        }
      })
      .catch((err: unknown) => {
        showToast(
          err instanceof Error ? err.message : 'Unable to verify Paystack transaction.',
          'error'
        );
      })
      .finally(() => {
        setVerifyingPaystack(false);
        const cleanUrl = window.location.pathname;
        window.history.replaceState({}, '', cleanUrl);
      });
  }, [id, showToast]);

  // Always fetch live order state from backend on navigation/mount
  useEffect(() => {
    if (!id) return;
    let active = true;
    const cached = usePlatformStore.getState().orders.find((o) => o.id === id);
    if (!cached) {
      setLoading(true);
    } else {
      setFetchedOrder(cached);
    }
    api.orders
      .get(id)
      .then((o) => {
        if (!active || !o || !o.id) return;
        setFetchedOrder(o);
        usePlatformStore.setState((state) => ({
          orders: state.orders.some((item) => item.id === o.id)
            ? state.orders.map((item) => (item.id === o.id ? o : item))
            : [o, ...state.orders],
        }));
      })
      .catch(() => {
        // Order not found or inaccessible
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const order = fetchedOrder || orders.find((o) => o.id === id);
  const currentBuyer = buyers.find(
    (b) =>
      (order?.buyerId && b.id === order.buyerId) ||
      (user.buyerId && b.id === user.buyerId) ||
      (user.email && b.email.toLowerCase() === user.email.toLowerCase())
  );
  const profile = resolveOrderFulfillment(order, currentBuyer);
  const orderDocs = documents.filter(
    (d) =>
      d.orderId === order?.id &&
      (profile.allowedDocTypes.includes(d.type) || d.type === 'Other Documents')
  );

  const handleManualSync = async () => {
    if (!id) return;
    setSyncing(true);
    try {
      const [refreshed, txs] = await Promise.all([
        api.orders.get(id),
        api.payments.listForOrder(id).catch(() => null),
        usePlatformStore.getState().syncFromBackend(true),
      ]);
      if (refreshed) {
        setFetchedOrder(refreshed);
        usePlatformStore.setState((state) => ({
          orders: state.orders.map((o) => (o.id === refreshed.id ? refreshed : o)),
        }));
      }
      if (txs) {
        setTransactions(txs);
      }
      showToast('Order status, documents, and payment history refreshed.');
    } catch {
      showToast('Failed to refresh order details.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleDownload = async (docId: string, docName: string) => {
    try {
      await api.documents.download(docId, docName);
      showToast(`Downloaded ${docName}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to download document.';
      showToast(msg, 'error');
    }
  };

  const handleDownloadPdf = async (docType: 'proforma' | 'invoice' | 'packing_list') => {
    if (!order || downloadingPdf) return;
    setDownloadingPdf(docType);
    try {
      await api.orders.downloadPdf(order.id, docType);
      showToast('Trade document PDF downloaded.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to generate PDF.';
      showToast(msg, 'error');
    } finally {
      setDownloadingPdf(null);
    }
  };

  const handleDownloadCompliancePack = async () => {
    if (!order || downloadingPdf) return;
    setDownloadingPdf('compliance_pack');
    try {
      await api.orders.downloadCompliancePack(order.id);
      showToast(`Export compliance pack downloaded for ${order.id}.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to build compliance ZIP.';
      showToast(msg, 'error');
    } finally {
      setDownloadingPdf(null);
    }
  };

  const handleSubmitPaymentProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order || !proofRef.trim() || submittingProof) return;
    setSubmittingProof(true);
    try {
      let storagePath: string | undefined;
      let filename: string | undefined;
      if (proofFile) {
        const uploaded = await api.upload.document(proofFile);
        storagePath = uploaded.key || uploaded.url;
        filename = proofFile.name;
      }

      const updated = await api.orders.submitPaymentProof(order.id, {
        paymentRef: proofRef.trim(),
        paymentDate: proofDate,
        paymentMethod: order.paymentMethodUsed || undefined,
        amountSent: Number(proofAmount) > 0 ? Number(proofAmount) : undefined,
        storagePath,
        filename,
      });
      setFetchedOrder(updated);
      usePlatformStore.setState((state) => ({
        orders: state.orders.map((o) => (o.id === updated.id ? updated : o)),
      }));
      setProofRef('');
      setProofAmount('');
      setProofFile(null);
      setShowProofForm(false);
      showToast('Payment reference submitted to NYULI Accounts for verification.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to submit payment proof.';
      showToast(msg, 'error');
    } finally {
      setSubmittingProof(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-hairline rounded p-12 text-center max-w-[600px] mx-auto my-8 shadow-2xs">
        <Loader2 className="w-8 h-8 text-forest animate-spin mx-auto mb-4" />
        <p className="text-[15px] font-semibold text-ink">Loading Order Record...</p>
        <p className="text-[13px] text-ink-secondary mt-1">Retrieving fulfillment and trade ledger details.</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="bg-white border border-hairline rounded p-12 text-center max-w-[600px] mx-auto my-8 shadow-2xs">
        <p className="text-[16px] font-semibold text-ink mb-2">Consignment {id} Not Found</p>
        <p className="text-[13.5px] text-ink-secondary mb-5">
          This order reference is not associated with your verified account.
        </p>
        <Link href="/portal/orders" className="bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-5 py-2.5 rounded transition-colors inline-block">
          &larr; Back to Orders Directory
        </Link>
      </div>
    );
  }

  const orderCurrency = order.currency || profile.currency;
  const isOrderCancelled = (order.statusLabel || '').trim().toLowerCase() === 'cancelled';
  const canBuyerCancel =
    (order.statusLabel || '').trim().toLowerCase() === 'pending confirmation' &&
    (order.milestoneIndex ?? 0) === 0 &&
    order.paymentStatus === 'Unpaid';

  const handleReorder = () => {
    const items = order.lineItems || [];
    if (items.length === 0) return;
    const { addedCount, skippedOutOfStock, skippedMissing } = loadOrderItemsIntoCart(
      items,
      products,
      addToCartWithQty
    );
    if (addedCount === 0) {
      const skipped = [...skippedOutOfStock, ...skippedMissing].join(', ');
      showToast(
        skipped
          ? `Could not reorder — currently unavailable: ${skipped}.`
          : 'No items from this order are currently available.',
        'error'
      );
      return;
    }
    const skippedNote =
      skippedOutOfStock.length > 0
        ? ` Skipped out-of-stock: ${skippedOutOfStock.join(', ')}.`
        : '';
    showToast(`Loaded ${addedCount} item${addedCount === 1 ? '' : 's'} into your cart.${skippedNote}`);
    router.push('/portal/checkout');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/portal/orders"
          className="inline-flex items-center gap-1.5 text-[13px] text-forest font-medium hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Orders</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {order.lineItems && order.lineItems.length > 0 && (
            <button
              type="button"
              onClick={handleReorder}
              className="text-[12px] font-medium text-white bg-forest hover:bg-forest-dark px-3 py-1.5 rounded transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reorder Items</span>
            </button>
          )}
          {profile.allowProformaPdf && (
            <button
              type="button"
              onClick={() => handleDownloadPdf('proforma')}
              disabled={Boolean(downloadingPdf)}
              className="text-[12px] font-medium text-ink hover:text-forest border border-hairline bg-white hover:bg-offwhite px-3 py-1.5 rounded transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5 text-forest" />
              <span>{downloadingPdf === 'proforma' ? 'Generating...' : 'Proforma PDF'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => handleDownloadPdf('invoice')}
            disabled={Boolean(downloadingPdf)}
            className="text-[12px] font-medium text-ink hover:text-forest border border-hairline bg-white hover:bg-offwhite px-3 py-1.5 rounded transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5 text-forest" />
            <span>
              {downloadingPdf === 'invoice' ? 'Generating...' : profile.invoicePdfLabel}
            </span>
          </button>
          <button
            type="button"
            onClick={() => handleDownloadPdf('packing_list')}
            disabled={Boolean(downloadingPdf)}
            className="text-[12px] font-medium text-ink hover:text-forest border border-hairline bg-white hover:bg-offwhite px-3 py-1.5 rounded transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5 text-forest" />
            <span>{downloadingPdf === 'packing_list' ? 'Generating...' : 'Packing List'}</span>
          </button>
          {!profile.isDomestic && !profile.isIndividual && (
            <button
              type="button"
              onClick={handleDownloadCompliancePack}
              disabled={Boolean(downloadingPdf)}
              className="text-[12px] font-medium text-forest border border-forest/40 bg-sage/35 hover:bg-sage/60 px-3 py-1.5 rounded transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              title="Download Commercial Invoice, Packing List, Proforma, and all uploaded trade documents in one ZIP"
            >
              <Download className="w-3.5 h-3.5" />
              <span>
                {downloadingPdf === 'compliance_pack' ? 'Packaging ZIP...' : 'Compliance Pack (.zip)'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={handleManualSync}
            disabled={syncing}
            className="text-[12px] font-medium text-ink hover:text-forest border border-hairline bg-white hover:bg-offwhite px-3 py-1.5 rounded transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-forest' : 'text-forest'}`} />
            <span>{syncing ? 'Syncing...' : 'Refresh'}</span>
          </button>
          {canBuyerCancel && (
            <button
              type="button"
              onClick={() => setCancelModalOpen(true)}
              className="text-[12px] font-medium text-red-700 hover:text-white border border-red-200 bg-red-50/70 hover:bg-red-700 hover:border-red-700 px-3 py-1.5 rounded transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Cancel Order</span>
            </button>
          )}
        </div>
      </div>

      {/* Order Header Card */}
      <div className="bg-white border border-hairline rounded p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
            <h2 className="font-heading font-semibold text-[22px] text-ink">{order.id}</h2>
            {order.buyerPoNumber && (
              <span className="text-[11.5px] font-mono font-medium text-ink bg-offwhite border border-hairline px-2 py-0.5 rounded">
                PO: {order.buyerPoNumber}
              </span>
            )}
            <span className="text-[11px] font-bold uppercase tracking-wider text-forest bg-sage/60 px-2 py-0.5 rounded">
              {profile.shortBadge}
            </span>
            <Badge status={order.statusLabel} />
            <Badge status={order.paymentStatus} />
          </div>
          <p className="text-[14px] text-ink-secondary">
            {order.product} · <strong className="text-ink tabular-nums">{order.quantity}</strong> · Ordered {order.orderDate} · {profile.destinationLabel}: <strong className="text-ink">{order.destination || '—'}</strong>
          </p>
        </div>

        {order.logistics?.eta && (
          <div className="bg-sage/60 border border-sage-dark rounded px-4 py-2.5 text-left lg:text-right shrink-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-forest">
              {profile.etaLabel}
            </p>
            <p className="font-heading font-semibold text-[16px] text-ink tabular-nums">
              {order.logistics.eta}
            </p>
          </div>
        )}
      </div>

      {/* Milestone Progress Stepper (4-Tier Aware) */}
      <MilestoneStepper
        currentIndex={order.milestoneIndex}
        statusLabel={order.statusLabel}
        marketType={order.marketType}
        profile={profile}
      />

      {/* Itemized Pricing Schedule (when structured line items exist) */}
      {order.lineItems && order.lineItems.length > 0 && (
        <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs">
          <div className="px-6 py-3.5 border-b border-hairline flex items-center justify-between">
            <h3 className="font-heading font-semibold text-[15px] text-ink">
              Itemized Produce Schedule
            </h3>
            <span className="text-[12px] text-ink-secondary tabular-nums">
              {order.lineItems.length} line{order.lineItems.length === 1 ? '' : 's'} · {orderCurrency}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead className="bg-offwhite border-b border-hairline text-[11px] uppercase tracking-wider text-ink-secondary">
                <tr>
                  <th className="py-2.5 px-6 font-semibold">Commodity</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Cartons</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Net Qty</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Unit Rate</th>
                  <th className="py-2.5 px-6 font-semibold text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {order.lineItems.map((item, idx) => (
                  <tr key={`${item.productId}-${idx}`}>
                    <td className="py-3 px-6">
                      <span className="font-medium text-ink">{item.productName}</span>
                      {item.tierApplied === 'wholesale' && (
                        <span className="ml-2 text-[10.5px] font-semibold uppercase tracking-wider text-forest bg-sage/60 px-1.5 py-0.5 rounded">
                          Wholesale
                        </span>
                      )}
                      {item.hsCode && (
                        <span className="block text-[11px] text-ink-secondary font-mono">
                          HS {item.hsCode}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-ink">{item.cartons}</td>
                    <td className="py-3 px-4 text-right tabular-nums text-ink-secondary">
                      {item.totalUnits} {item.pricingUnit}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-ink-secondary">
                      {item.unitPrice !== null
                        ? `${formatMoney(item.unitPrice, orderCurrency)} / ${item.pricingUnit}`
                        : 'Quote'}
                    </td>
                    <td className="py-3 px-6 text-right tabular-nums font-semibold text-ink">
                      {item.lineTotal !== null
                        ? formatMoney(item.lineTotal, orderCurrency)
                        : 'Quote'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Two Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Timeline + Telemetry + Order Documents + Correspondence */}
        <div className="lg:col-span-7 space-y-6">
          <TrackingTimeline
            timeline={order.timeline}
            profile={profile}
            destination={order.destination}
            statusLabel={order.statusLabel}
          />

          <ColdChainTelemetryPanel
            orderId={order.id}
            defaultContainerNo={order.logistics?.containerNo}
            defaultCarrier={order.logistics?.carrier}
            defaultCargo={order.product}
            defaultRoute={`Kumasi -> ${order.destination}`}
            defaultEta={order.logistics?.eta}
          />

          {/* Associated Order Documents (Tier-Scoped) */}
          <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs">
            <div className="px-6 py-4 border-b border-hairline flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-forest" />
                <h3 className="font-heading font-semibold text-[15.5px] text-ink">
                  {profile.documentsTitle}
                </h3>
              </div>
              <span className="text-[12px] text-ink-secondary">{orderDocs.length} file(s)</span>
            </div>

            {orderDocs.length === 0 ? (
              <div className="p-6 text-[13.5px] text-ink-secondary bg-offwhite/50">
                {profile.emptyDocsHint}
              </div>
            ) : (
              <div className="divide-y divide-hairline">
                {orderDocs.map((doc) => (
                  <div key={doc.id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-medium text-ink truncate">{doc.type}</p>
                      <p className="text-[12px] text-ink-secondary truncate tabular-nums">
                        {doc.name} · Uploaded {doc.date}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownload(doc.id, doc.name)}
                      className="inline-flex items-center gap-1.5 border border-hairline hover:border-forest text-forest text-[12.5px] font-medium px-3 py-1.5 rounded shrink-0 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <OrderMessageThread orderId={order.id} currentRole="buyer" />
        </div>

        {/* Right Column: Logistics Details + Payment Records & Proof */}
        <div className="lg:col-span-5 space-y-6">
          <LogisticsCard
            logistics={order.logistics}
            marketType={order.marketType}
            profile={profile}
            digitalAddress={order.digitalAddress}
            deliveryMethod={order.deliveryMethod}
            destination={order.destination}
          />

          {/* Payment Card */}
          <div className="bg-white border border-hairline rounded p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-forest" />
                <h3 className="font-heading font-semibold text-[15.5px] text-ink">
                  Payment Ledger
                </h3>
              </div>
              <Badge status={order.paymentStatus} />
            </div>

            <dl className="divide-y divide-hairline text-[13.5px]">
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-ink-secondary">Order Total</dt>
                <dd className="font-semibold text-ink tabular-nums">{order.orderTotal}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-ink-secondary">Amount Paid</dt>
                <dd className="text-ink tabular-nums">{order.amountPaid}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-ink-secondary">Outstanding Balance</dt>
                <dd className="font-semibold text-forest tabular-nums">{order.balance}</dd>
              </div>
              {order.paymentMethodUsed && (
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-ink-secondary">Settlement Method</dt>
                  <dd className="text-ink text-right">{order.paymentMethodUsed}</dd>
                </div>
              )}
              {order.paymentRef && (
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-ink-secondary">Payment Reference</dt>
                  <dd className="font-medium text-ink tabular-nums">{order.paymentRef}</dd>
                </div>
              )}
              {order.hasPaymentProof && (
                <div className="py-2.5 flex justify-between items-center gap-4">
                  <dt className="text-ink-secondary">Uploaded Receipt</dt>
                  <dd>
                    <button
                      type="button"
                      onClick={() =>
                        api.orders
                          .downloadPaymentProof(order.id, order.paymentProofFilename || 'receipt.pdf')
                          .catch((err) =>
                            showToast(err instanceof Error ? err.message : 'Download failed', 'error')
                          )
                      }
                      className="text-forest text-[12.5px] font-medium hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{order.paymentProofFilename || 'Download Receipt'}</span>
                    </button>
                  </dd>
                </div>
              )}
            </dl>

            {verifyingPaystack && (
              <div className="p-3 rounded bg-sage/50 border border-forest/30 flex items-center gap-2 text-[12.5px] text-forest font-medium">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>Verifying your Paystack MoMo / Card payment...</span>
              </div>
            )}

            {order.paymentStatus !== 'Paid in Full' &&
              order.statusLabel !== 'Cancelled' &&
              typeof order.balanceAmount === 'number' &&
              order.balanceAmount > 0 &&
              paystackConfig?.configured &&
              paystackConfig.enabledCurrencies.includes(orderCurrency) && (
                <div className="pt-3 border-t border-hairline space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink">
                      <Smartphone className="w-4 h-4 text-forest" />
                      <span>Pay Online via Paystack</span>
                    </div>
                    {paystackConfig.mode === 'test' && (
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-gold-soft text-[#7A5908] border border-gold/40">
                        Test Mode
                      </span>
                    )}
                  </div>

                  {!profile.isIndividual && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-1.5 text-[12px]">
                        <button
                          type="button"
                          onClick={() => setPayMode('full')}
                          className={`py-1.5 px-2.5 rounded border font-medium transition-colors cursor-pointer ${
                            payMode === 'full'
                              ? 'border-forest bg-sage/50 text-forest'
                              : 'border-hairline text-ink-secondary hover:bg-offwhite'
                          }`}
                        >
                          Full Balance
                        </button>
                        <button
                          type="button"
                          onClick={() => setPayMode('deposit')}
                          className={`py-1.5 px-2.5 rounded border font-medium transition-colors cursor-pointer ${
                            payMode === 'deposit'
                              ? 'border-forest bg-sage/50 text-forest'
                              : 'border-hairline text-ink-secondary hover:bg-offwhite'
                          }`}
                        >
                          Custom Deposit
                        </button>
                      </div>
                      {payMode === 'deposit' && (
                        <div>
                          <label className="block text-[11px] font-medium text-ink-secondary mb-1">
                            Deposit Amount ({orderCurrency}) — Max {formatMoney(order.balanceAmount, orderCurrency)}
                          </label>
                          <input
                            type="number"
                            min="1"
                            max={order.balanceAmount}
                            step="0.01"
                            value={depositAmountInput}
                            onChange={(e) => setDepositAmountInput(e.target.value)}
                            placeholder={String(Math.round(order.balanceAmount * 50) / 100)}
                            className="input-field text-[13px] tabular-nums"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={initiatingPaystack}
                    onClick={async () => {
                      let overrideAmt: number | undefined;
                      if (!profile.isIndividual && payMode === 'deposit') {
                        const parsed = parseFloat(depositAmountInput);
                        if (!Number.isFinite(parsed) || parsed <= 0 || parsed > (order.balanceAmount || 0)) {
                          showToast(
                            `Enter a deposit between 1 and ${formatMoney(order.balanceAmount, orderCurrency)}.`,
                            'error'
                          );
                          return;
                        }
                        overrideAmt = parsed;
                      }
                      setInitiatingPaystack(true);
                      try {
                        const init = await api.payments.initializePaystack(order.id, overrideAmt);
                        if (!/^https:\/\//i.test(init.authorizationUrl || '')) {
                          throw new Error('Invalid Paystack checkout URL returned by server.');
                        }
                        window.location.assign(init.authorizationUrl);
                      } catch (err: unknown) {
                        showToast(
                          err instanceof Error ? err.message : 'Unable to start Paystack checkout.',
                          'error'
                        );
                        setInitiatingPaystack(false);
                      }
                    }}
                    className="w-full bg-forest hover:bg-forest-dark text-white text-[13px] font-medium py-2.5 px-4 rounded transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer shadow-xs"
                  >
                    {initiatingPaystack ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Connecting to Paystack...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        <span>
                          Pay{' '}
                          {!profile.isIndividual && payMode === 'deposit' && parseFloat(depositAmountInput) > 0
                            ? formatMoney(parseFloat(depositAmountInput), orderCurrency)
                            : formatMoney(order.balanceAmount, orderCurrency)}{' '}
                          via MoMo / Card
                        </span>
                      </>
                    )}
                  </button>
                  <p className="text-[11px] text-ink-secondary">
                    Secured by Paystack · Supports MTN MoMo, Telecel Cash, AirtelTigo Money &amp; Visa/Mastercard.
                  </p>
                </div>
              )}

            {transactions.length > 0 && (
              <div className="pt-3 border-t border-hairline space-y-2">
                <p className="text-[11.5px] font-semibold uppercase tracking-wider text-ink-secondary">
                  Online Payment Attempts
                </p>
                <div className="space-y-1.5">
                  {transactions.slice(0, 5).map((tx) => (
                    <div
                      key={tx.id}
                      className="p-2.5 rounded bg-offwhite border border-hairline text-[12px] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-ink tabular-nums truncate">
                          {formatMoney(tx.amountMajor, tx.currency)}{' '}
                          {tx.channelDetail ? `· ${tx.channelDetail}` : ''}
                        </p>
                        <p className="text-[11px] font-mono text-ink-secondary truncate">
                          {tx.reference}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {tx.status === 'success' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-forest bg-sage px-2 py-0.5 rounded">
                            <CheckCircle2 className="w-3 h-3" />
                            Paid
                          </span>
                        ) : (
                          <span className="text-[11px] font-medium text-ink-secondary bg-white border border-hairline px-2 py-0.5 rounded capitalize">
                            {tx.status}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {order.paymentStatus !== 'Paid in Full' && !isOrderCancelled && (
              <div className="pt-2 border-t border-hairline">
                {!showProofForm ? (
                  <button
                    type="button"
                    onClick={() => setShowProofForm(true)}
                    className="w-full border border-forest text-forest hover:bg-forest hover:text-white text-[13px] font-medium py-2 rounded transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {order.paymentRef
                        ? 'Update Payment Proof / Receipt'
                        : 'Submit MoMo / Wire Payment Proof'}
                    </span>
                  </button>
                ) : (
                  <form onSubmit={handleSubmitPaymentProof} className="space-y-3 pt-1">
                    <div className="flex items-center justify-between">
                      <p className="text-[12.5px] font-semibold text-ink">
                        Submit Payment Reference
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowProofForm(false)}
                        className="text-[11.5px] text-ink-secondary hover:text-ink cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-medium text-ink-secondary mb-1">
                        Transaction / MoMo / SWIFT Reference *
                      </label>
                      <input
                        type="text"
                        required
                        value={proofRef}
                        onChange={(e) => setProofRef(e.target.value)}
                        placeholder={
                          order.marketType === 'domestic'
                            ? 'e.g. MOMO-2026-88412'
                            : 'e.g. SWIFT-NL-90341'
                        }
                        className="input-field text-[13px] tabular-nums"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11.5px] font-medium text-ink-secondary mb-1">
                          Amount Sent ({orderCurrency})
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={proofAmount}
                          onChange={(e) => setProofAmount(e.target.value)}
                          placeholder={order.balanceAmount ? String(order.balanceAmount) : '0.00'}
                          className="input-field text-[13px] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11.5px] font-medium text-ink-secondary mb-1">
                          Payment Date
                        </label>
                        <input
                          type="date"
                          value={proofDate}
                          onChange={(e) => setProofDate(e.target.value)}
                          className="input-field text-[13px] tabular-nums"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-medium text-ink-secondary mb-1">
                        Receipt / Transfer Slip (PDF or Image, optional)
                      </label>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                        className="text-[12px] text-ink-secondary w-full"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submittingProof}
                      className="w-full bg-forest hover:bg-forest-dark text-white text-[13px] font-medium py-2 rounded transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {submittingProof && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>{submittingProof ? 'Submitting...' : 'Submit Payment Proof'}</span>
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <CancelOrderModal
        isOpen={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        orderId={order.id}
        role="buyer"
        paymentStatus={order.paymentStatus}
        onConfirm={async (reason) => {
          try {
            const updated = await cancelOrder(order.id, reason);
            setFetchedOrder(updated);
            showToast(`Order ${order.id} has been cancelled.`);
          } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Failed to cancel order.';
            showToast(msg, 'error');
            throw err;
          }
        }}
      />
    </div>
  );
}
