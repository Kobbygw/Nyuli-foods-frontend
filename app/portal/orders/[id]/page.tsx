'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { api } from '@/lib/api';
import { Order } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { MilestoneStepper } from '@/components/tracking/MilestoneStepper';
import { TrackingTimeline } from '@/components/tracking/TrackingTimeline';
import { LogisticsCard } from '@/components/tracking/LogisticsCard';
import { useToast } from '@/components/ui/Toast';
import { usePageTitle } from '@/lib/usePageTitle';
import { ArrowLeft, Download, FileText, CreditCard, Loader2, RefreshCw } from 'lucide-react';

export default function OrderTrackingPage() {
  const params = useParams();
  const id = params?.id as string;
  usePageTitle(id ? `Order ${id} Tracking` : 'Order Tracking');

  const { orders, documents, syncFromBackend } = usePlatformStore();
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
  const orderDocs = documents.filter((d) => d.orderId === order?.id);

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
      showToast('Consignment tracking telemetry updated from Port of Tema.');
    } catch {
      showToast('Failed to refresh consignment telemetry.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleDownload = (docName: string, docType?: string) => {
    if (!order) return;
    const certText = `NYULI FOODS EXPORT OPERATIONS DESK\nCertified Statutory Trade Document\n\nConsignment ID: ${order.id}\nDocument: ${docName}\nClassification: ${docType || 'Statutory Export Certificate'}\nDischarge Port: ${order.destination}\nExporter: NYULI Foods Limited, Tema Port Operations, Ghana\nStatus: PPRSD Phytosanitary Clearance Authenticated\nIssued: ${new Date().toISOString()}\n`;
    const blob = new Blob([certText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = docName.endsWith('.pdf') ? docName.replace('.pdf', '.txt') : `${docName}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Downloaded certified copy: ${docName}`);
  };

  if (loading) {
    return (
      <div className="bg-white border border-hairline rounded p-12 text-center max-w-[600px] mx-auto my-8 shadow-2xs">
        <Loader2 className="w-8 h-8 text-forest animate-spin mx-auto mb-4" />
        <p className="text-[15px] font-semibold text-ink">Loading Consignment Telemetry...</p>
        <p className="text-[13px] text-ink-secondary mt-1">Fetching maritime tracking ex-Port of Tema.</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="bg-white border border-hairline rounded p-12 text-center max-w-[600px] mx-auto my-8 shadow-2xs">
        <p className="text-[16px] font-semibold text-ink mb-2">Consignment {id} Not Found</p>
        <p className="text-[13.5px] text-ink-secondary mb-5">
          This order reference is not associated with your verified importer account.
        </p>
        <Link href="/portal/orders" className="bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-5 py-2.5 rounded transition-colors inline-block">
          &larr; Back to Consignments Directory
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/portal/orders"
          className="inline-flex items-center gap-1.5 text-[13px] text-forest font-medium hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Consignments</span>
        </Link>

        <button
          type="button"
          onClick={handleManualSync}
          disabled={syncing}
          className="text-[12px] font-medium text-ink hover:text-forest border border-hairline bg-white hover:bg-offwhite px-3 py-1.5 rounded transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-forest' : 'text-forest'}`} />
          <span>{syncing ? 'Syncing...' : 'Sync Telemetry'}</span>
        </button>
      </div>

      {/* Order Header Card */}
      <div className="bg-white border border-hairline rounded p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
            <h2 className="font-heading font-semibold text-[22px] text-ink">{order.id}</h2>
            <span className="text-[11px] font-bold uppercase tracking-wider text-forest bg-sage/60 px-2 py-0.5 rounded">
              {order.marketType === 'domestic' ? 'Ghana Domestic' : 'Ocean Export'}
            </span>
            <Badge status={order.statusLabel} />
            <Badge status={order.paymentStatus} />
          </div>
          <p className="text-[14px] text-ink-secondary">
            {order.product} · <strong className="text-ink tabular-nums">{order.quantity}</strong> · Ordered {order.orderDate} · {order.marketType === 'domestic' ? 'Destination:' : 'Discharge Port:'} <strong className="text-ink">{order.destination}</strong>
          </p>
        </div>

        {order.logistics?.eta && (
          <div className="bg-sage/60 border border-sage-dark rounded px-4 py-2.5 text-left lg:text-right shrink-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-forest">
              {order.marketType === 'domestic' ? 'Expected Delivery' : 'Estimated Arrival'}
            </p>
            <p className="font-heading font-semibold text-[16px] text-ink tabular-nums">
              {order.logistics.eta}
            </p>
          </div>
        )}
      </div>

      {/* Milestone Progress Stepper */}
      <MilestoneStepper currentIndex={order.milestoneIndex} marketType={order.marketType} />

      {/* Two Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Timeline + Order Documents */}
        <div className="lg:col-span-7 space-y-6">
          <TrackingTimeline timeline={order.timeline} />

          {/* Associated Order Documents */}
          <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs">
            <div className="px-6 py-4 border-b border-hairline flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-forest" />
                <h3 className="font-heading font-semibold text-[15.5px] text-ink">
                  {order.marketType === 'domestic' ? 'Delivery Notes & Invoices' : 'Consignment & Export Documents'}
                </h3>
              </div>
              <span className="text-[12px] text-ink-secondary">{orderDocs.length} file(s)</span>
            </div>

            {orderDocs.length === 0 ? (
              <div className="p-6 text-[13.5px] text-ink-secondary bg-offwhite/50">
                {order.marketType === 'domestic'
                  ? 'No domestic delivery receipts or invoices generated yet. Commercial waybills will appear here as the order progresses.'
                  : 'No export documents uploaded for this order yet. Phytosanitary certificates and bills of lading will appear here as the consignment progresses.'}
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
                      onClick={() => handleDownload(doc.name, doc.type)}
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
        </div>

        {/* Right Column: Logistics Details + Payment Records */}
        <div className="lg:col-span-5 space-y-6">
          <LogisticsCard
            logistics={order.logistics}
            marketType={order.marketType}
            digitalAddress={order.digitalAddress}
            deliveryMethod={order.deliveryMethod}
            destination={order.destination}
          />

          {/* Payment Card */}
          <div className="bg-white border border-hairline rounded p-6 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-forest" />
                <h3 className="font-heading font-semibold text-[15.5px] text-ink">
                  Payment Information
                </h3>
              </div>
              <Badge status={order.paymentStatus} />
            </div>

            <dl className="divide-y divide-hairline text-[13.5px]">
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-ink-secondary">Order Total</dt>
                <dd className="font-medium text-ink">{order.orderTotal}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-ink-secondary">Amount Paid</dt>
                <dd className="text-ink">{order.amountPaid}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-ink-secondary">Outstanding Balance</dt>
                <dd className="font-semibold text-forest">{order.balance}</dd>
              </div>
              {order.paymentRef && (
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-ink-secondary">Wire Reference</dt>
                  <dd className="font-medium text-ink tabular-nums">{order.paymentRef}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </div>
    </div>
  );
}
