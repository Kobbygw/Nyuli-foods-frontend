'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { api } from '@/lib/api';
import { Order } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/ui/Toast';
import { usePageTitle } from '@/lib/usePageTitle';
import { SHIPMENT_MILESTONES, DOMESTIC_MILESTONES, DOCUMENT_TYPES } from '@/lib/constants';
import { MilestoneIndex, PaymentStatus, DocumentType } from '@/types';
import { ArrowLeft, Upload, Trash2, Download, Save, Ship, CreditCard, Loader2, AlertCircle, RefreshCw } from 'lucide-react';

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
    uploadDocument,
    removeDocument,
    syncFromBackend,
  } = usePlatformStore();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [fetchedOrder, setFetchedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!id) return;
    const existing = orders.find((o) => o.id === id);
    if (existing) {
      setFetchedOrder(existing);
    } else {
      setLoading(true);
      api.orders
        .get(id)
        .then((o) => {
          if (o && o.id) setFetchedOrder(o);
        })
        .catch(() => syncFromBackend())
        .finally(() => setLoading(false));
    }
  }, [id, orders, syncFromBackend]);

  const order = fetchedOrder || orders.find((o) => o.id === id);
  const buyer = buyers.find((b) => b.id === order?.buyerId);
  const orderDocs = documents.filter((d) => d.orderId === order?.id);

  const isDomestic = order?.marketType === 'domestic';
  const activeMilestones = isDomestic ? DOMESTIC_MILESTONES : SHIPMENT_MILESTONES;

  // Milestone Form State
  const [selectedMilestone, setSelectedMilestone] = useState<MilestoneIndex>(0);
  const [location, setLocation] = useState('Port of Tema, Ghana');
  const [note, setNote] = useState('');
  const [notifyBuyer, setNotifyBuyer] = useState(true);
  const [updatingMilestone, setUpdatingMilestone] = useState(false);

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
  const [savingPayment, setSavingPayment] = useState(false);

  // Doc Upload State
  const [docType, setDocType] = useState<DocumentType>('Phytosanitary Certificate');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [downloadingDocId, setDownloadingDocId] = useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Synchronize local form inputs whenever the order updates
  useEffect(() => {
    if (order) {
      setSelectedMilestone((order.milestoneIndex as MilestoneIndex) ?? 0);
      setCarrier(order.logistics?.carrier || '');
      setContainerNo(order.logistics?.containerNo || '');
      setTrackingRef(order.logistics?.trackingRef || '');
      setDispatchDate(order.logistics?.dispatchDate || '');
      setEta(order.logistics?.eta || '');
      setPaymentStatus((order.paymentStatus as PaymentStatus) || 'Unpaid');
      setPaymentRef(order.paymentRef || '');
      setPaymentDate(order.paymentDate || '');
    }
  }, [order]);

  const handleManualSync = async () => {
    if (!id) return;
    setSyncing(true);
    try {
      const refreshed = await api.orders.get(id);
      if (refreshed) {
        setFetchedOrder(refreshed);
        usePlatformStore.setState((state) => ({
          orders: state.orders.map((o) => (o.id === refreshed.id ? refreshed : o)),
        }));
      }
      showToast('Consignment data refreshed from live database.');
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

  const handleStatusUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) {
      showToast('Please provide an operational note for the timeline.', 'error');
      return;
    }
    setUpdatingMilestone(true);
    try {
      const milestoneLabel = activeMilestones[selectedMilestone] || 'Updated';
      updateMilestone(order.id, selectedMilestone, location, note.trim(), notifyBuyer);
      showToast(`Order status updated to "${milestoneLabel}".`);
      setNote('');
      // Refresh local copy
      const refreshed = await api.orders.get(order.id);
      if (refreshed) setFetchedOrder(refreshed);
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
      updateLogistics(order.id, {
        carrier,
        containerNo,
        trackingRef,
        dispatchDate,
        eta,
      });
      showToast('Logistics and container tracking information saved.');
      const refreshed = await api.orders.get(order.id);
      if (refreshed) setFetchedOrder(refreshed);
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
      updatePayment(order.id, {
        status: paymentStatus,
        ref: paymentRef,
        date: paymentDate,
      });
      showToast(`Payment record updated to "${paymentStatus}".`);
      const refreshed = await api.orders.get(order.id);
      if (refreshed) setFetchedOrder(refreshed);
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/admin/orders"
          className="inline-flex items-center gap-1.5 text-[13px] text-forest font-medium hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Orders Registry</span>
        </Link>

        <button
          type="button"
          onClick={handleManualSync}
          disabled={syncing}
          className="text-[12px] font-medium text-ink hover:text-forest border border-hairline bg-white hover:bg-offwhite px-3 py-1.5 rounded transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-forest' : 'text-forest'}`} />
          <span>{syncing ? 'Syncing...' : 'Sync Live'}</span>
        </button>
      </div>

      {/* Top Order & Buyer Summary */}
      <div className="bg-white border border-hairline rounded p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
            <h2 className="font-heading font-semibold text-[22px] text-ink">{order.id}</h2>
            <span className="text-[11px] font-bold uppercase tracking-wider text-forest bg-sage/60 px-2 py-0.5 rounded">
              {isDomestic ? 'Ghana Domestic' : 'Ocean Export'}
            </span>
            <Badge status={order.statusLabel} />
            <Badge status={order.paymentStatus} />
          </div>
          <p className="text-[14px] text-ink-secondary">
            {order.product} · <strong className="text-ink tabular-nums">{order.quantity}</strong> · Ordered {order.orderDate} · {isDomestic ? 'Delivery Point:' : 'Discharge Port:'} <strong className="text-ink">{order.destination}</strong>
          </p>
        </div>

        <div className="bg-offwhite border border-hairline rounded px-4 py-3 text-[13px] shrink-0">
          <p className="font-semibold text-ink">{buyer?.company || order.buyerCompany}</p>
          <p className="text-ink-secondary">
            {buyer?.contact || order.contactName} · {buyer?.email || order.country}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Status Controller + Document Manager */}
        <div className="lg:col-span-7 space-y-6">
          {/* Milestone Status Management Panel */}
          <div className="bg-white border border-hairline rounded p-6 shadow-2xs">
            <h3 className="font-heading font-semibold text-[16px] text-ink mb-4">
              Update Order &amp; Cold-Chain Milestone
            </h3>

            <form onSubmit={handleStatusUpdate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    Milestone Stage
                  </label>
                  <select
                    value={selectedMilestone}
                    onChange={(e) => setSelectedMilestone(Number(e.target.value) as MilestoneIndex)}
                    className="input-field"
                  >
                    {activeMilestones.map((m, i) => (
                      <option key={m} value={i}>
                        0{i + 1}. {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    Live Operational Location
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Update Note (Visible on Buyer Timeline) *
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. Phytosanitary inspection completed by PPRSD. Reefer container sealed and transferred to quay."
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
                  <span>Dispatch immediate alert to buyer portal</span>
                </label>

                <button
                  type="submit"
                  disabled={updatingMilestone}
                  className="bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-5 py-2 rounded transition-colors disabled:opacity-50 inline-flex items-center gap-1.5 shadow-xs"
                >
                  {updatingMilestone && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{updatingMilestone ? 'Updating...' : 'Update Milestone Status'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Document Management */}
          <div className="bg-white border border-hairline rounded p-6 space-y-5 shadow-2xs">
            <h3 className="font-heading font-semibold text-[16px] text-ink">
              Export Compliance Documents
            </h3>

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
                  {DOCUMENT_TYPES.map((t) => (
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
                  No documents uploaded for this order yet.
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
                        onClick={() => {
                          removeDocument(d.id);
                          showToast('Document removed.');
                        }}
                        className="text-red-700 text-[12.5px] hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Logistics Details + Payment Records */}
        <div className="lg:col-span-5 space-y-6">
          {/* Logistics Management Form */}
          <div className="bg-white border border-hairline rounded p-6 shadow-2xs">
            <div className="flex items-center gap-2 mb-4">
              <Ship className="w-4 h-4 text-forest" />
              <h3 className="font-heading font-semibold text-[16px] text-ink">
                {isDomestic ? 'Road Delivery Logistics' : 'Carrier & Vessel Information'}
              </h3>
            </div>

            <form onSubmit={handleLogisticsSave} className="space-y-3.5">
              <div>
                <label className="block text-[12px] font-medium text-ink-secondary mb-1">
                  {isDomestic ? 'Road Carrier / Logistics Fleet' : 'Carrier / Shipping Line'}
                </label>
                <input
                  type="text"
                  placeholder={isDomestic ? 'e.g. NYULI Cold Fleet Van 02' : 'e.g. Maersk Line'}
                  value={carrier}
                  onChange={(e) => setCarrier(e.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-ink-secondary mb-1">
                  {isDomestic ? 'Delivery Van Reg / Plate No' : 'Container Number'}
                </label>
                <input
                  type="text"
                  placeholder={isDomestic ? 'e.g. GE-4920-24' : 'e.g. MSKU 482910-4'}
                  value={containerNo}
                  onChange={(e) => setContainerNo(e.target.value)}
                  className="input-field tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-ink-secondary mb-1">
                  {isDomestic ? 'Delivery Waybill Reference' : 'Carrier Tracking Reference'}
                </label>
                <input
                  type="text"
                  placeholder={isDomestic ? 'e.g. WB-ACC-2026-08' : 'e.g. MAE-GH-992041'}
                  value={trackingRef}
                  onChange={(e) => setTrackingRef(e.target.value)}
                  className="input-field tabular-nums"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-ink-secondary mb-1">
                    {isDomestic ? 'Dispatch Schedule' : 'Dispatch Date'}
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
                    {isDomestic ? 'Expected Delivery' : 'Estimated Arrival (ETA)'}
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
                disabled={savingLogistics}
                className="w-full border border-forest text-forest hover:bg-forest hover:text-white text-[13.5px] font-medium py-2 rounded transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {savingLogistics ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving Logistics...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Logistics Details</span>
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
                  <option value="Deposit Paid">Deposit Paid (50%)</option>
                  <option value="Paid in Full">Paid in Full (100%)</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-ink-secondary mb-1">
                  Wire Transfer Reference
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
                disabled={savingPayment}
                className="w-full border border-forest text-forest hover:bg-forest hover:text-white text-[13.5px] font-medium py-2 rounded transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                {savingPayment ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving Payment...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Update Payment Record</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
