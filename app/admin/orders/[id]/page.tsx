'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { api } from '@/lib/api';
import { Order, PaymentTransaction } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { OrderMessageThread } from '@/components/orders/OrderMessageThread';
import { ColdChainTelemetryPanel } from '@/components/orders/ColdChainTelemetryPanel';
import { CancelOrderModal } from '@/components/orders/CancelOrderModal';
import { MilestoneStepper } from '@/components/tracking/MilestoneStepper';
import { TrackingTimeline } from '@/components/tracking/TrackingTimeline';
import { useToast } from '@/components/ui/Toast';
import { usePageTitle } from '@/lib/usePageTitle';
import { resolveOrderFulfillment } from '@/lib/buyer-capabilities';
import { formatMoney } from '@/lib/pricing';
import { MilestoneIndex, PaymentStatus, DocumentType } from '@/types';
import { ArrowLeft, Upload, Download, Save, Ship, Truck, Plane, Store, CreditCard, Loader2, AlertCircle, RefreshCw, FileDown, XCircle } from 'lucide-react';

export default function AdminOrderDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  usePageTitle(id ? `Order ${id} Logistics & Reefer Sealing — Admin` : 'Order Logistics — Admin');

  const {
    orders,
    buyers,
    documents,
    updateMilestone,
    updateLogistics,
    updatePayment,
    updateOrderQuote,
    cancelOrder,
    uploadDocument,
    removeDocument,
    syncFromBackend,
  } = usePlatformStore();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [fetchedOrder, setFetchedOrder] = useState<Order | null>(null);

  // Always fetch live consignment state from backend on navigation/mount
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
  const buyer = buyers.find((b) => b.id === order?.buyerId);
  const orderDocs = documents.filter((d) => d.orderId === order?.id);

  const profile = useMemo(() => resolveOrderFulfillment(order, buyer), [order, buyer]);
  const isDomestic = profile.isDomestic;
  const activeMilestones = profile.milestones;

  // Milestone Form State
  const [selectedMilestone, setSelectedMilestone] = useState<MilestoneIndex>(0);
  const [location, setLocation] = useState('');
  const [reeferTemp, setReeferTemp] = useState('');
  const [note, setNote] = useState('');
  const [notifyBuyer, setNotifyBuyer] = useState(true);
  const [confirmRegression, setConfirmRegression] = useState(false);
  const [updatingMilestone, setUpdatingMilestone] = useState(false);
  const [telemetryRefreshKey, setTelemetryRefreshKey] = useState(0);

  // Logistics Form State
  const [carrier, setCarrier] = useState('');
  const [containerNo, setContainerNo] = useState('');
  const [trackingRef, setTrackingRef] = useState('');
  const [dispatchDate, setDispatchDate] = useState('');
  const [eta, setEta] = useState('');
  const [savingLogistics, setSavingLogistics] = useState(false);

  // Payment Form State
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('Unpaid');
  const [paymentRef, setPaymentRef] = useState('');
  const [paymentDate, setPaymentDate] = useState('');
  const [paidAmountInput, setPaidAmountInput] = useState('');
  const [savingPayment, setSavingPayment] = useState(false);
  const [quoteTotalInput, setQuoteTotalInput] = useState('');
  const [quoteNoteInput, setQuoteNoteInput] = useState('');
  const [savingQuote, setSavingQuote] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [verifyingRef, setVerifyingRef] = useState<string | null>(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    api.payments
      .listForOrder(id)
      .then((list) => setTransactions(list))
      .catch(() => {});
  }, [id]);

  // Doc Upload State — strictly scoped to the buyer's 4-tier allowed document types
  const [docType, setDocType] = useState<DocumentType>(profile.defaultDocType);
  const [docFile, setDocFile] = useState<File | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [downloadingDocId, setDownloadingDocId] = useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Synchronize local form inputs ONLY when the underlying order data or buyer tier actually changes
  const orderSyncSignature = order
    ? [
        order.id,
        order.statusLabel,
        order.milestoneIndex,
        order.logistics?.carrier || '',
        order.logistics?.containerNo || '',
        order.logistics?.trackingRef || '',
        order.logistics?.dispatchDate || '',
        order.logistics?.eta || '',
        order.paymentStatus || '',
        order.paymentRef || '',
        order.paymentDate || '',
        order.paidAmount ?? '',
        profile.tierKey,
        profile.isDepotPickup ? 'pickup' : 'delivery',
      ].join('|')
    : '';

  useEffect(() => {
    if (!order) return;
    const maxIdx = profile.milestones.length - 1;
    const currentIdx = Math.min(order.milestoneIndex ?? 0, maxIdx);
    const isPending = order.statusLabel === 'Pending Confirmation';
    // Smartly pre-select stage 0 for Pending Confirmation, or the next logical stage once confirmed
    const suggestedIdx = (
      isPending ? 0 : Math.min(maxIdx, currentIdx + 1)
    ) as MilestoneIndex;
    setSelectedMilestone(suggestedIdx);
    setConfirmRegression(false);
    setCarrier(order.logistics?.carrier || '');
    setContainerNo(order.logistics?.containerNo || '');
    setTrackingRef(order.logistics?.trackingRef || '');
    setDispatchDate(order.logistics?.dispatchDate || '');
    setEta(order.logistics?.eta || '');
    setPaymentStatus((order.paymentStatus as PaymentStatus) || 'Unpaid');
    setPaymentRef(order.paymentRef || '');
    setPaymentDate(order.paymentDate || '');
    setPaidAmountInput(order.paidAmount && order.paidAmount > 0 ? String(order.paidAmount) : '');
    setDocType((prev) =>
      profile.allowedDocTypes.includes(prev) ? prev : profile.defaultDocType
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderSyncSignature]);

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
      setTelemetryRefreshKey((k) => k + 1);
      showToast('Consignment, documents, telemetry, and payments refreshed.');
    } catch {
      showToast('Failed to refresh consignment data.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-hairline rounded p-12 text-center max-w-[620px] mx-auto my-12 shadow-2xs">
        <Loader2 className="w-8 h-8 text-forest animate-spin mx-auto mb-4" />
        <h3 className="font-heading font-semibold text-[17px] text-ink">
          Loading Consignment Record...
        </h3>
        <p className="text-[13.5px] text-ink-secondary mt-1">
          Querying maritime database for order {id}.
        </p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="bg-white border border-hairline rounded p-8 sm:p-12 text-center max-w-[600px] mx-auto my-12 shadow-2xs">
        <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-700 mx-auto flex items-center justify-center mb-4">
          <AlertCircle className="w-6 h-6 stroke-[2]" />
        </div>
        <h3 className="font-heading font-semibold text-[18px] text-ink mb-1.5">
          Consignment {id} Not Found
        </h3>
        <p className="text-[14px] text-ink-secondary mb-6">
          The requested export consignment order could not be located in the operational database.
        </p>
        <Link
          href="/admin/orders"
          className="bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-5 py-2.5 rounded transition-colors inline-block"
        >
          &larr; Return to Orders Registry
        </Link>
      </div>
    );
  }

  const maxMilestoneIdx = activeMilestones.length - 1;
  const isOrderCancelled = (order.statusLabel || '').trim().toLowerCase() === 'cancelled';
  const isOrderDelivered = order.statusLabel === 'Delivered';
  const isMovingBackward =
    selectedMilestone < (order.milestoneIndex ?? 0) ||
    (isOrderDelivered && selectedMilestone < maxMilestoneIdx);

  const defaultLocationForOrder = profile.isDomestic
    ? 'NYULI Packhouse, Kumasi'
    : profile.isAirParcel
    ? 'Kotoka International Airport, Accra'
    : 'Port of Tema, Ghana';

  const handleApplyStageTemplate = () => {
    const stageName = activeMilestones[selectedMilestone] || 'Milestone updated';
    if (!location.trim()) {
      setLocation(defaultLocationForOrder);
    }
    setNote(`Order progressed to "${stageName}" by NYULI Operations.`);
  };

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isOrderCancelled) {
      showToast('Cancelled orders cannot be updated.', 'error');
      return;
    }
    if (isMovingBackward && !confirmRegression) {
      showToast('Confirm the backward stage change checkbox before reverting an order stage.', 'error');
      return;
    }
    if (!note.trim()) {
      showToast('Please provide an operational note for the timeline.', 'error');
      return;
    }
    setUpdatingMilestone(true);
    try {
      const milestoneLabel = activeMilestones[selectedMilestone] || 'Updated';
      const resolvedLocation = location.trim() || defaultLocationForOrder;
      const updated = await updateMilestone(
        order.id,
        selectedMilestone,
        resolvedLocation,
        note.trim(),
        notifyBuyer,
        {
          stageName: milestoneLabel,
          reeferTemp: reeferTemp.trim() || undefined,
          allowRegression: isMovingBackward ? confirmRegression : false,
        }
      );
      setFetchedOrder(updated);
      if (reeferTemp.trim()) {
        setTelemetryRefreshKey((k) => k + 1);
      }
      showToast(`Order milestone updated to "${milestoneLabel}".`);
      setNote('');
      setReeferTemp('');
      setConfirmRegression(false);
    } catch (err: any) {
      showToast(err?.message || 'Failed to update milestone status.', 'error');
    } finally {
      setUpdatingMilestone(false);
    }
  };

  const handleLogisticsSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLogistics(true);
    try {
      const updated = await updateLogistics(order.id, {
        carrier,
        containerNo,
        trackingRef,
        dispatchDate,
        eta,
      });
      setFetchedOrder(updated);
      showToast('Logistics and container tracking information saved.');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save logistics details.', 'error');
    } finally {
      setSavingLogistics(false);
    }
  };

  const handlePaymentSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPayment(true);
    try {
      const parsedPaid =
        paidAmountInput.trim() !== '' && !Number.isNaN(Number(paidAmountInput))
          ? Number(paidAmountInput)
          : undefined;
      const updated = await updatePayment(order.id, {
        status: paymentStatus,
        ref: paymentRef,
        date: paymentDate,
        paidAmount: parsedPaid,
      });
      setFetchedOrder(updated);
      showToast(`Payment record updated to "${paymentStatus}".`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to update payment record.', 'error');
    } finally {
      setSavingPayment(false);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  };

  const handleDocUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docFile) {
      showToast('Please choose a PDF, Word, or image file to upload.', 'error');
      return;
    }

    setUploadingDoc(true);
    try {
      const uploaded = await api.upload.document(docFile);
      await uploadDocument({
        name: docFile.name,
        type: docType,
        orderId: order.id,
        buyerId: order.buyerId,
        size: formatFileSize(docFile.size),
        storagePath: uploaded.key || uploaded.url,
      });
      showToast(`${docType} uploaded and published to buyer vault.`);
      setDocFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Document upload failed.';
      showToast(msg, 'error');
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleDocDownload = async (docId: string, docName: string) => {
    setDownloadingDocId(docId);
    try {
      await api.documents.download(docId, docName);
      showToast(`Downloaded ${docName}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to download document.';
      showToast(msg, 'error');
    } finally {
      setDownloadingDocId(null);
    }
  };

  const handleDownloadPdf = async (docType: 'proforma' | 'invoice' | 'packing_list') => {
    if (!order || downloadingPdf) return;
    setDownloadingPdf(docType);
    try {
      await api.orders.downloadPdf(order.id, docType);
      showToast('Branded trade document PDF downloaded.');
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-1.5 text-[13px] text-forest font-medium hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Orders Registry</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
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
          <button
            type="button"
            onClick={handleDownloadCompliancePack}
            disabled={Boolean(downloadingPdf)}
            className="text-[12px] font-medium text-forest border border-forest/40 bg-sage/35 hover:bg-sage/60 px-3 py-1.5 rounded transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              {downloadingPdf === 'compliance_pack' ? 'Packaging ZIP...' : 'Compliance Pack (.zip)'}
            </span>
          </button>
          <button
            type="button"
            onClick={handleManualSync}
            disabled={syncing}
            className="text-[12px] font-medium text-ink hover:text-forest border border-hairline bg-white hover:bg-offwhite px-3 py-1.5 rounded transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-forest' : 'text-forest'}`} />
            <span>{syncing ? 'Syncing...' : 'Sync Live'}</span>
          </button>
          {!isOrderCancelled && !isOrderDelivered && (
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

      {/* Top Order & Buyer Summary */}
      <div className="bg-white border border-hairline rounded p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
            <h2 className="font-heading font-semibold text-[22px] text-ink">{order.id}</h2>
            {order.buyerPoNumber && (
              <span className="text-[11.5px] font-mono font-medium text-ink bg-offwhite border border-hairline px-2 py-0.5 rounded">
                PO: {order.buyerPoNumber}
              </span>
            )}
            {order.isGuest && (
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                Guest Checkout
              </span>
            )}
            {order.trackingCode && (
              <span className="text-[11.5px] font-mono font-semibold text-forest bg-offwhite border border-hairline px-2 py-0.5 rounded">
                Track: {order.trackingCode}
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

        <div className="bg-offwhite border border-hairline rounded px-4 py-3 text-[13px] shrink-0">
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-forest mb-0.5">
            {profile.tierLabel}
          </p>
          <p className="font-semibold text-ink">{buyer?.company || order.buyerCompany}</p>
          <p className="text-ink-secondary">
            {buyer?.contact || order.contactName} · {buyer?.email || order.guestEmail || order.country}
          </p>
        </div>
      </div>

      {/* Itemized Produce Schedule (when structured line items exist) */}
      {order.lineItems && order.lineItems.length > 0 && (
        <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs">
          <div className="px-6 py-3.5 border-b border-hairline flex items-center justify-between">
            <h3 className="font-heading font-semibold text-[15px] text-ink">
              Itemized Produce Schedule
            </h3>
            <span className="text-[12px] text-ink-secondary tabular-nums">
              {order.lineItems.length} line{order.lineItems.length === 1 ? '' : 's'} · {order.currency || profile.currency}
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
                        ? `${formatMoney(item.unitPrice, order.currency || profile.currency)} / ${item.pricingUnit}`
                        : 'Quote'}
                    </td>
                    <td className="py-3 px-6 text-right tabular-nums font-semibold text-ink">
                      {item.lineTotal !== null
                        ? formatMoney(item.lineTotal, order.currency || profile.currency)
                        : 'Quote'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Live Fulfillment Progress Stepper */}
      <MilestoneStepper
        currentIndex={order.milestoneIndex}
        statusLabel={order.statusLabel}
        marketType={order.marketType}
        profile={profile}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Status Controller + Document Manager */}
        <div className="lg:col-span-7 space-y-6">
          {/* Milestone Status Management Panel */}
          <div className="bg-white border border-hairline rounded p-6 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h3 className="font-heading font-semibold text-[16px] text-ink">
                Update Order &amp; Cold-Chain Milestone
              </h3>
              {!isOrderCancelled && (
                <button
                  type="button"
                  onClick={handleApplyStageTemplate}
                  className="text-[12px] font-medium text-forest hover:underline cursor-pointer"
                >
                  Use standard stage note
                </button>
              )}
            </div>

            {isOrderCancelled ? (
              <div className="bg-red-50/70 border border-red-200 rounded p-4 text-[13px] text-red-900">
                This order is cancelled. Fulfillment milestones and timeline updates are locked.
              </div>
            ) : (
              <form onSubmit={handleStatusUpdate} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-1">
                    <label className="block text-[12.5px] font-medium text-ink mb-1">
                      Milestone Stage
                    </label>
                    <select
                      value={selectedMilestone}
                      onChange={(e) => {
                        setSelectedMilestone(Number(e.target.value) as MilestoneIndex);
                        setConfirmRegression(false);
                      }}
                      className="input-field"
                    >
                      {activeMilestones.map((m, i) => {
                        const isCurr =
                          order.statusLabel !== 'Pending Confirmation' && i === order.milestoneIndex;
                        return (
                          <option key={m} value={i}>
                            0{i + 1}. {m}
                            {isCurr ? ' (Current)' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="sm:col-span-1">
                    <label className="block text-[12.5px] font-medium text-ink mb-1">
                      Operational Location
                    </label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder={defaultLocationForOrder}
                      className="input-field"
                    />
                  </div>

                  <div className="sm:col-span-1">
                    <label className="block text-[12.5px] font-medium text-ink mb-1">
                      Cold-Chain Temp (Optional)
                    </label>
                    <input
                      type="text"
                      value={reeferTemp}
                      onChange={(e) => setReeferTemp(e.target.value)}
                      placeholder="e.g. -18.5°C"
                      className="input-field tabular-nums"
                    />
                  </div>
                </div>

                {isMovingBackward && (
                  <div className="bg-amber-50 border border-amber-200 rounded p-3.5 space-y-2 text-[12.5px] text-amber-900">
                    <p className="font-medium">
                      You selected an earlier stage than the order&rsquo;s current milestone.
                    </p>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={confirmRegression}
                        onChange={(e) => setConfirmRegression(e.target.checked)}
                        className="accent-forest"
                      />
                      <span>Confirm moving this order backward to an earlier milestone</span>
                    </label>
                  </div>
                )}

                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    Update Note (Visible on Buyer Timeline) *
                  </label>
                  <textarea
                    rows={2}
                    required
                    placeholder={profile.notePlaceholder}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="input-field"
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <label className="flex items-center gap-2 text-[13px] text-ink-secondary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notifyBuyer}
                      onChange={(e) => setNotifyBuyer(e.target.checked)}
                      className="accent-forest"
                    />
                    <span>Notify buyer via portal and email</span>
                  </label>

                  <button
                    type="submit"
                    disabled={updatingMilestone || (isMovingBackward && !confirmRegression)}
                    className="bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-5 py-2 rounded transition-colors disabled:opacity-50 inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                  >
                    {updatingMilestone && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{updatingMilestone ? 'Updating...' : 'Update Milestone Status'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Live Tracking Activity Timeline (Exact Buyer View) */}
          <TrackingTimeline
            timeline={order.timeline}
            profile={profile}
            destination={order.destination}
            statusLabel={order.statusLabel}
          />

          {/* Document Management (Scoped to Buyer Tier) */}
          <div className="bg-white border border-hairline rounded p-6 space-y-5 shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-heading font-semibold text-[16px] text-ink">
                {profile.documentsTitle}
              </h3>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary bg-offwhite border border-hairline px-2 py-0.5 rounded">
                {profile.allowedDocTypes.length} eligible types
              </span>
            </div>

            <form
              onSubmit={handleDocUpload}
              className="border border-dashed border-hairline bg-offwhite rounded p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as DocumentType)}
                  className="input-field"
                >
                  {profile.allowedDocTypes.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.jpg,.jpeg,.png"
                  onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                  className="text-[12.5px] text-ink-secondary self-center"
                />
              </div>

              <button
                type="submit"
                disabled={uploadingDoc || !docFile}
                className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13px] font-medium px-4 py-2 rounded transition-colors shadow-xs disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {uploadingDoc ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Uploading Document...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    <span>Upload Document to Buyer Vault</span>
                  </>
                )}
              </button>
            </form>

            <div className="divide-y divide-hairline border-t border-hairline">
              {orderDocs.length === 0 ? (
                <p className="py-4 text-[13.5px] text-ink-secondary">
                  {profile.emptyDocsHint}
                </p>
              ) : (
                orderDocs.map((d) => (
                  <div key={d.id} className="py-3 flex items-center justify-between gap-3 text-[13.5px]">
                    <div className="min-w-0">
                      <p className="font-medium text-ink truncate">{d.type}</p>
                      <p className="text-[12px] text-ink-secondary truncate tabular-nums">
                        {d.name} &bull; {d.size || 'File'} &bull; Uploaded {d.date}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        disabled={downloadingDocId === d.id}
                        onClick={() => handleDocDownload(d.id, d.name)}
                        className="text-forest font-medium text-[12.5px] hover:underline disabled:opacity-50 cursor-pointer"
                      >
                        {downloadingDocId === d.id ? 'Downloading...' : 'Download'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await removeDocument(d.id);
                            showToast('Document removed.');
                          } catch (err: unknown) {
                            showToast(
                              err instanceof Error ? err.message : 'Unable to remove document.',
                              'error'
                            );
                          }
                        }}
                        className="text-red-700 text-[12.5px] hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <ColdChainTelemetryPanel
            key={telemetryRefreshKey}
            orderId={order.id}
            defaultContainerNo={order.logistics?.containerNo}
            defaultCarrier={order.logistics?.carrier}
            defaultCargo={order.product}
            defaultRoute={`Kumasi -> ${order.destination}`}
            defaultEta={order.logistics?.eta}
            isAdmin={true}
          />

          <OrderMessageThread orderId={order.id} currentRole="admin" />
        </div>

        {/* Right Column: Logistics Details + Payment Records */}
        <div className="lg:col-span-5 space-y-6">
          {/* Logistics Management Form */}
          <div className="bg-white border border-hairline rounded p-6 shadow-2xs">
            <div className="flex items-center gap-2 mb-4">
              {profile.isDepotPickup ? (
                <Store className="w-4 h-4 text-forest" />
              ) : profile.isDomestic ? (
                <Truck className="w-4 h-4 text-forest" />
              ) : profile.isAirParcel ? (
                <Plane className="w-4 h-4 text-forest" />
              ) : (
                <Ship className="w-4 h-4 text-forest" />
              )}
              <h3 className="font-heading font-semibold text-[16px] text-ink">
                {profile.logisticsCardTitle}
              </h3>
            </div>

            <form onSubmit={handleLogisticsSave} className="space-y-3.5">
              <div>
                <label className="block text-[12px] font-medium text-ink-secondary mb-1">
                  {profile.carrierLabel}
                </label>
                <input
                  type="text"
                  placeholder={profile.carrierPlaceholder}
                  value={carrier}
                  onChange={(e) => setCarrier(e.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-ink-secondary mb-1">
                  {profile.unitIdLabel}
                </label>
                <input
                  type="text"
                  placeholder={profile.unitIdPlaceholder}
                  value={containerNo}
                  onChange={(e) => setContainerNo(e.target.value)}
                  className="input-field tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-ink-secondary mb-1">
                  {profile.trackingRefLabel}
                </label>
                <input
                  type="text"
                  placeholder={profile.trackingRefPlaceholder}
                  value={trackingRef}
                  onChange={(e) => setTrackingRef(e.target.value)}
                  className="input-field tabular-nums"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-ink-secondary mb-1">
                    {profile.dispatchLabel}
                  </label>
                  <input
                    type="date"
                    value={dispatchDate}
                    onChange={(e) => setDispatchDate(e.target.value)}
                    className="input-field tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-ink-secondary mb-1">
                    {profile.etaLabel}
                  </label>
                  <input
                    type="date"
                    value={eta}
                    onChange={(e) => setEta(e.target.value)}
                    className="input-field tabular-nums"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingLogistics || isOrderCancelled}
                className="w-full border border-forest text-forest hover:bg-forest hover:text-white text-[13.5px] font-medium py-2 rounded transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {savingLogistics ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving Logistics...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>{isOrderCancelled ? 'Logistics Locked (Cancelled)' : 'Save Logistics Details'}</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Payment Management Form */}
          <div className="bg-white border border-hairline rounded p-6 shadow-2xs">
            <div className="flex items-center gap-2 mb-4">
              <CreditCard className="w-4 h-4 text-forest" />
              <h3 className="font-heading font-semibold text-[16px] text-ink">
                Payment Records
              </h3>
            </div>

            <div className="mb-4 p-3 rounded bg-offwhite border border-hairline text-[12.5px] space-y-1">
              <div className="flex justify-between">
                <span className="text-ink-secondary">Order Total:</span>
                <span className="font-semibold text-ink tabular-nums">{order.orderTotal}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-secondary">Recorded Paid:</span>
                <span className="text-ink tabular-nums">{order.amountPaid}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink-secondary">Balance Due:</span>
                <span className="font-semibold text-forest tabular-nums">{order.balance}</span>
              </div>
              {order.hasPaymentProof && (
                <div className="pt-1.5 mt-1.5 border-t border-hairline flex justify-between items-center">
                  <span className="text-ink-secondary">Buyer Receipt:</span>
                  <button
                    type="button"
                    onClick={() =>
                      api.orders
                        .downloadPaymentProof(order.id, order.paymentProofFilename || 'receipt.pdf')
                        .catch((err) =>
                          showToast(err instanceof Error ? err.message : 'Download failed', 'error')
                        )
                    }
                    className="text-forest font-medium hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{order.paymentProofFilename || 'Download Receipt'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Paystack Online Transactions Audit Trail & Reconciliation */}
            {transactions.length > 0 && (
              <div className="mb-4 p-3 rounded bg-offwhite border border-hairline space-y-2 text-[12px]">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-secondary">
                    Paystack Transactions ({transactions.length})
                  </span>
                </div>
                <div className="divide-y divide-hairline/70">
                  {transactions.map((tx) => (
                    <div key={tx.id} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-ink tabular-nums">
                          {formatMoney(tx.amountMajor, tx.currency)}
                          {tx.channelDetail ? ` · ${tx.channelDetail}` : ''}
                          {tx.mode === 'test' && (
                            <span className="ml-1.5 text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-gold-soft text-[#7A5908]">
                              Test
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] font-mono text-ink-secondary truncate">
                          {tx.reference}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge
                          status={
                            tx.status === 'success'
                              ? 'Paid in Full'
                              : tx.status === 'failed'
                              ? 'Rejected'
                              : 'Pending'
                          }
                        >
                          {tx.status === 'success' ? 'Verified' : tx.status}
                        </Badge>
                        {tx.status !== 'success' && (
                          <button
                            type="button"
                            disabled={verifyingRef === tx.reference}
                            onClick={async () => {
                              setVerifyingRef(tx.reference);
                              try {
                                const res = await api.payments.verifyPaystack(tx.reference);
                                setFetchedOrder(res.order);
                                usePlatformStore.setState((state) => ({
                                  orders: state.orders.map((o) =>
                                    o.id === res.order.id ? res.order : o
                                  ),
                                }));
                                setTransactions((prev) =>
                                  prev.map((item) =>
                                    item.reference === res.transaction.reference
                                      ? res.transaction
                                      : item
                                  )
                                );
                                showToast(
                                  res.verified
                                    ? `Transaction ${tx.reference} verified and credited.`
                                    : `Paystack status: ${res.status}.`
                                );
                              } catch (err: unknown) {
                                showToast(
                                  err instanceof Error ? err.message : 'Re-verification failed.',
                                  'error'
                                );
                              } finally {
                                setVerifyingRef(null);
                              }
                            }}
                            className="text-[11.5px] font-medium text-forest hover:underline disabled:opacity-50 cursor-pointer"
                          >
                            {verifyingRef === tx.reference ? 'Checking...' : 'Re-verify'}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handlePaymentSave} className="space-y-3.5">
              <div>
                <label className="block text-[12px] font-medium text-ink-secondary mb-1">
                  Payment Status
                </label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                  className="input-field"
                >
                  <option value="Unpaid">Unpaid</option>
                  <option value="Proof Submitted">Proof Submitted (Verify)</option>
                  <option value="Deposit Paid">Deposit Paid</option>
                  <option value="Paid in Full">Paid in Full (100%)</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-ink-secondary mb-1">
                  Exact Amount Received ({order.currency || (isDomestic ? 'GHS' : 'USD')})
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder={order.totalAmount ? String(order.totalAmount) : 'Optional exact amount'}
                  value={paidAmountInput}
                  onChange={(e) => setPaidAmountInput(e.target.value)}
                  className="input-field tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-ink-secondary mb-1">
                  MoMo / Bank / Wire Reference
                </label>
                <input
                  type="text"
                  placeholder="e.g. WIRE-NL-88412"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  className="input-field tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-ink-secondary mb-1">
                  Payment Receipt Date
                </label>
                <input
                  type="date"
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="input-field tabular-nums"
                />
              </div>

              <button
                type="submit"
                disabled={savingPayment || isOrderCancelled}
                className="w-full border border-forest text-forest hover:bg-forest hover:text-white text-[13.5px] font-medium py-2 rounded transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {savingPayment ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving Payment...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>{isOrderCancelled ? 'Payments Locked (Cancelled)' : 'Update Payment Record'}</span>
                  </>
                )}
              </button>
            </form>

            {/* Set / Revise Authoritative Commercial Quote Total */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const parsedTotal = parseFloat(quoteTotalInput);
                if (!Number.isFinite(parsedTotal) || parsedTotal <= 0) {
                  showToast('Enter a valid positive quote amount.', 'error');
                  return;
                }
                setSavingQuote(true);
                try {
                  const updated = await updateOrderQuote(order.id, {
                    totalAmount: parsedTotal,
                    note: quoteNoteInput.trim() || undefined,
                    notifyBuyer: true,
                  });
                  setFetchedOrder(updated);
                  setQuoteTotalInput('');
                  setQuoteNoteInput('');
                  showToast(`Order quote total set to ${updated.orderTotal}.`);
                } catch (err: unknown) {
                  showToast(
                    err instanceof Error ? err.message : 'Unable to update order quote.',
                    'error'
                  );
                } finally {
                  setSavingQuote(false);
                }
              }}
              className="mt-5 pt-5 border-t border-hairline space-y-3"
            >
              <div>
                <h4 className="font-heading font-semibold text-[13.5px] text-ink">
                  Set / Revise Quote Total ({order.currency || (isDomestic ? 'GHS' : 'USD')})
                </h4>
                <p className="text-[11.5px] text-ink-secondary mt-0.5">
                  Issues an authoritative total for Proforma/Commercial invoices and updates balance due.
                </p>
              </div>
              <input
                type="number"
                min="0.01"
                step="0.01"
                required
                placeholder={order.totalAmount ? String(order.totalAmount) : 'e.g. 14500.00'}
                value={quoteTotalInput}
                onChange={(e) => setQuoteTotalInput(e.target.value)}
                className="input-field tabular-nums"
              />
              <input
                type="text"
                placeholder="Quote note (optional, e.g. Includes CIF Rotterdam freight)"
                value={quoteNoteInput}
                onChange={(e) => setQuoteNoteInput(e.target.value)}
                className="input-field"
              />
              <button
                type="submit"
                disabled={savingQuote || isOrderCancelled}
                className="w-full bg-forest hover:bg-forest-dark text-white text-[13px] font-medium py-2 rounded transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {savingQuote ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving Quote...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>{isOrderCancelled ? 'Quote Locked (Cancelled)' : 'Publish Commercial Quote'}</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>

      <CancelOrderModal
        isOpen={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        orderId={order.id}
        role="admin"
        paymentStatus={order.paymentStatus}
        onConfirm={async (reason) => {
          try {
            const updated = await cancelOrder(order.id, reason);
            setFetchedOrder(updated);
            showToast(`Order ${order.id} has been cancelled and the buyer notified.`);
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
