'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { usePlatformStore } from '@/lib/store';
import { useToast } from '@/components/ui/Toast';
import { Badge } from '@/components/ui/Badge';
import { OrderProductSummary } from '@/components/orders/OrderProductSummary';
import { api } from '@/lib/api';
import { resolveOrderFulfillment } from '@/lib/buyer-capabilities';
import { Inquiry, MarketType, Order, Buyer } from '@/types';
import {
  Clock,
  Package,
  Truck,
  Layers,
  Plus,
  AlertTriangle,
  ArrowRight,
  Building2,
  FileCheck,
  CheckCircle2,
  RefreshCw,
  MessageSquare,
  Inbox,
  Check,
  MapPin,
  Globe,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type MarketFilter = 'all' | MarketType;

function isOrderDomestic(o: Order): boolean {
  return o.marketType === 'domestic' || (o.country || '').trim().toLowerCase() === 'ghana';
}

function isBuyerDomestic(b: Buyer): boolean {
  return b.buyerType === 'domestic' || (b.country || '').trim().toLowerCase() === 'ghana';
}

export default function AdminDashboardPage() {
  const { user, products, orders, buyers, documents, adminActivity, syncFromBackend } =
    usePlatformStore();
  const { showToast } = useToast();

  const [marketFilter, setMarketFilter] = useState<MarketFilter>('all');
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [updatingInquiryId, setUpdatingInquiryId] = useState<string | null>(null);

  const handleManualSync = useCallback(async () => {
    setSyncing(true);
    try {
      await syncFromBackend(true);
      try {
        const inqData = await api.inquiries.list();
        setInquiries(Array.isArray(inqData) ? inqData : []);
      } catch (err) {
        console.warn('Could not fetch inquiries from backend:', err);
      }
      showToast('Dashboard synchronized.');
    } catch (err) {
      console.error('Admin dashboard sync error:', err);
      showToast('Failed to sync with backend.', 'error');
    } finally {
      setSyncing(false);
    }
  }, [syncFromBackend, showToast]);

  useEffect(() => {
    let active = true;
    syncFromBackend().catch((err) => console.error('Admin dashboard sync error:', err));
    api.inquiries
      .list()
      .then((inqData) => {
        if (active) setInquiries(Array.isArray(inqData) ? inqData : []);
      })
      .catch((err) => console.warn('Could not fetch inquiries from backend:', err));
    return () => {
      active = false;
    };
  }, [syncFromBackend]);

  const handleUpdateInquiryStatus = async (id: string, newStatus: string) => {
    setUpdatingInquiryId(id);
    try {
      await api.inquiries.updateStatus(id, newStatus);
      setInquiries((prev) =>
        prev.map((i) => (i.id === id ? { ...i, status: newStatus } : i))
      );
      showToast(`Inquiry marked as ${newStatus}.`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update inquiry status.';
      showToast(msg, 'error');
    } finally {
      setUpdatingInquiryId(null);
    }
  };

  // Market-scoped orders and buyers
  const scopedOrders = useMemo(() => {
    if (marketFilter === 'all') return orders;
    return orders.filter((o) =>
      marketFilter === 'domestic' ? isOrderDomestic(o) : !isOrderDomestic(o)
    );
  }, [orders, marketFilter]);

  const scopedBuyers = useMemo(() => {
    if (marketFilter === 'all') return buyers;
    return buyers.filter((b) =>
      marketFilter === 'domestic' ? isBuyerDomestic(b) : !isBuyerDomestic(b)
    );
  }, [buyers, marketFilter]);

  // Live metrics from database
  const domesticOrdersCount = orders.filter(isOrderDomestic).length;
  const exportOrdersCount = orders.length - domesticOrdersCount;
  const domesticBuyersCount = buyers.filter(isBuyerDomestic).length;
  const exportBuyersCount = buyers.length - domesticBuyersCount;
  const uniqueCategories = new Set(products.map((p) => p.category).filter(Boolean)).size;

  const pendingReview = scopedOrders.filter((o) => o.statusLabel === 'Pending Confirmation');
  const inProcessing = scopedOrders.filter((o) => o.statusLabel === 'Processing');
  const inTransit = scopedOrders.filter(
    (o) => o.statusLabel === 'In Transit' || o.statusLabel === 'Dispatched'
  );
  const deliveredOrders = scopedOrders.filter((o) => o.statusLabel === 'Delivered');

  const pendingBuyers = scopedBuyers.filter(
    (b) => b.status === 'Pending Admin Approval' || Boolean(b.pendingUpgradeType)
  );
  const activeBuyers = scopedBuyers.filter((b) => b.status === 'Active');
  const newInquiries = inquiries.filter((i) => (i.status || '').toLowerCase() === 'new');

  // Tier-aware compliance document check:
  // - Ghana Individual & Company: never flagged for export compliance docs
  // - International Individual: flagged only if Dispatched without an Air Waybill
  // - International Company: flagged in Processing / Dispatched / In Transit without compliance docs
  const missingDocsOrders = scopedOrders.filter((o) => {
    const b = buyers.find((x) => x.id === o.buyerId);
    const profile = resolveOrderFulfillment(o, b);
    const orderDocs = documents.filter((d) => d.orderId === o.id);
    if (profile.requiresExportComplianceDocs) {
      return (
        (o.statusLabel === 'Processing' ||
          o.statusLabel === 'Dispatched' ||
          o.statusLabel === 'In Transit') &&
        orderDocs.length === 0
      );
    }
    if (profile.requiresAirWaybillOnDispatch) {
      return (
        o.statusLabel === 'Dispatched' &&
        !orderDocs.some((d) => d.type === 'Air Waybill')
      );
    }
    return false;
  });

  const totalPriorityActions =
    pendingBuyers.length +
    pendingReview.length +
    missingDocsOrders.length +
    (marketFilter === 'domestic' ? 0 : newInquiries.length);

  // Active dispatches (in-flight domestic road or international freight; excludes Delivered & Cancelled)
  const activeDispatches = scopedOrders.filter(
    (o) =>
      o.statusLabel !== 'Delivered' &&
      o.statusLabel !== 'Cancelled' &&
      (o.statusLabel === 'Dispatched' ||
        o.statusLabel === 'In Transit' ||
        Boolean(o.logistics?.carrier || o.logistics?.containerNo || o.logistics?.trackingRef))
  );

  return (
    <div className="space-y-6">
      {/* 1. Operations Header & Market Filter */}
      <div className="bg-white border border-hairline rounded p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <span className="inline-block text-[11px] font-bold uppercase tracking-[0.12em] text-forest bg-sage px-2 py-0.5 rounded">
              NYULI Operations
            </span>
            <h1 className="font-heading font-semibold text-[22px] sm:text-[25px] text-ink leading-tight">
              Operations Dashboard
            </h1>
            <p className="text-[13.5px] text-ink-secondary">
              Signed in as <strong className="text-ink">{user.name || user.email || 'Admin'}</strong> &bull; Domestic distribution and international export management.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleManualSync}
              disabled={syncing}
              className="border border-hairline hover:border-forest bg-white text-ink hover:text-forest text-[12.5px] font-medium px-3 py-2 rounded transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={cn('w-3.5 h-3.5', syncing && 'animate-spin')} />
              <span>{syncing ? 'Syncing...' : 'Refresh'}</span>
            </button>

            <Link
              href="/admin/products/new"
              className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[12.5px] font-medium px-4 py-2 rounded transition-colors shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </Link>
            <Link
              href="/admin/orders"
              className="bg-white border border-hairline hover:border-forest text-ink text-[12.5px] font-medium px-3.5 py-2 rounded transition-colors inline-flex items-center gap-1.5"
            >
              <Package className="w-3.5 h-3.5 text-forest" />
              <span>Orders ({orders.length})</span>
            </Link>
            <Link
              href="/admin/buyers"
              className="bg-white border border-hairline hover:border-forest text-ink text-[12.5px] font-medium px-3.5 py-2 rounded transition-colors inline-flex items-center gap-1.5"
            >
              <Building2 className="w-3.5 h-3.5 text-forest" />
              <span>Buyers ({buyers.length})</span>
            </Link>
          </div>
        </div>

        {/* Market Scope Switcher + Live System Summary */}
        <div className="mt-5 pt-4 border-t border-hairline space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="inline-flex items-center p-1 bg-offwhite border border-hairline rounded-md self-start">
              {(
                [
                  { key: 'all', label: 'All Markets' },
                  { key: 'domestic', label: 'Ghana Domestic' },
                  { key: 'international', label: 'International Export' },
                ] as { key: MarketFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setMarketFilter(tab.key)}
                  className={cn(
                    'px-3 py-1.5 text-[12px] font-medium rounded transition-colors cursor-pointer',
                    marketFilter === tab.key
                      ? 'bg-forest text-white shadow-2xs'
                      : 'text-ink-secondary hover:text-ink'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <span className="text-[11.5px] text-ink-secondary">
              {marketFilter === 'all'
                ? 'Showing combined domestic and export metrics'
                : marketFilter === 'domestic'
                ? 'Filtered to Ghana domestic orders and buyers'
                : 'Filtered to international export orders and buyers'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="bg-offwhite border border-hairline/80 rounded px-3.5 py-2.5 flex flex-col justify-between text-[12px]">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-ink text-[12px]">Product Catalog</span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-forest bg-white px-1.5 py-0.5 rounded border border-hairline/60">
                  {products.length > 0 ? 'Active' : 'Empty'}
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="font-heading font-semibold text-[15px] text-ink tabular-nums">
                  {products.length} SKU{products.length === 1 ? '' : 's'}
                </span>
                <span className="text-[11px] text-ink-secondary truncate">
                  {products.filter((p) => p.publishedPublic).length} public
                </span>
              </div>
              <p className="text-[10.5px] text-ink-secondary mt-1 truncate">
                {uniqueCategories} {uniqueCategories === 1 ? 'category' : 'categories'} &bull;{' '}
                {products.filter((p) => p.publishedBuyer).length} in buyer portal
              </p>
            </div>

            <div className="bg-offwhite border border-hairline/80 rounded px-3.5 py-2.5 flex flex-col justify-between text-[12px]">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-ink text-[12px]">Order Queue</span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-forest bg-white px-1.5 py-0.5 rounded border border-hairline/60">
                  {orders.length > 0 ? 'Active' : 'None'}
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="font-heading font-semibold text-[15px] text-ink tabular-nums">
                  {orders.filter((o) => o.statusLabel !== 'Delivered' && o.statusLabel !== 'Cancelled').length} Open
                </span>
                <span className="text-[11px] text-ink-secondary truncate">
                  {orders.length} total
                </span>
              </div>
              <p className="text-[10.5px] text-ink-secondary mt-1 truncate">
                {domesticOrdersCount} Ghana Domestic &bull; {exportOrdersCount} International Export
              </p>
            </div>

            <div className="bg-offwhite border border-hairline/80 rounded px-3.5 py-2.5 flex flex-col justify-between text-[12px]">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-ink text-[12px]">Buyer Accounts</span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-forest bg-white px-1.5 py-0.5 rounded border border-hairline/60">
                  {pendingBuyers.length > 0 ? `${pendingBuyers.length} Pending` : 'Up to date'}
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="font-heading font-semibold text-[15px] text-ink tabular-nums">
                  {buyers.length} Account{buyers.length === 1 ? '' : 's'}
                </span>
                <span className="text-[11px] text-ink-secondary truncate">
                  {activeBuyers.length} active
                </span>
              </div>
              <p className="text-[10.5px] text-ink-secondary mt-1 truncate">
                {domesticBuyersCount} Domestic &bull; {exportBuyersCount} Export
              </p>
            </div>

            <div className="bg-offwhite border border-hairline/80 rounded px-3.5 py-2.5 flex flex-col justify-between text-[12px]">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-ink text-[12px]">Document Vault</span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-forest bg-white px-1.5 py-0.5 rounded border border-hairline/60">
                  {documents.length > 0 ? 'Stored' : 'Ready'}
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="font-heading font-semibold text-[15px] text-ink tabular-nums">
                  {documents.length} File{documents.length === 1 ? '' : 's'}
                </span>
                <span className="text-[11px] text-ink-secondary truncate">
                  Linked to orders
                </span>
              </div>
              <p className="text-[10.5px] text-ink-secondary mt-1 truncate">
                Invoices, packing lists &amp; certificates
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Four Core Operations KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-hairline rounded p-5 hover-lift">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12.5px] font-medium text-ink-secondary">Pending Confirmation</span>
            <div className="w-8 h-8 rounded bg-gold/15 flex items-center justify-center text-[#7A5908]">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="font-heading font-semibold text-[26px] text-ink tabular-nums">
            {pendingReview.length}
          </p>
          <p className="text-[12px] text-[#7A5908] mt-1">
            {pendingReview.length === 0
              ? 'No orders awaiting confirmation'
              : `${pendingReview.length} order(s) need pricing or schedule lock`}
          </p>
        </div>

        <div className="bg-white border border-hairline rounded p-5 hover-lift">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12.5px] font-medium text-ink-secondary">In Processing</span>
            <div className="w-8 h-8 rounded bg-forest/10 flex items-center justify-center text-forest">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <p className="font-heading font-semibold text-[26px] text-ink tabular-nums">
            {inProcessing.length}
          </p>
          <p className="text-[12px] text-ink-secondary mt-1">
            {inProcessing.length === 0
              ? 'No orders currently in preparation'
              : `${inProcessing.length} order(s) being prepared and packed`}
          </p>
        </div>

        <div className="bg-white border border-hairline rounded p-5 hover-lift">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12.5px] font-medium text-ink-secondary">Dispatched &amp; In Transit</span>
            <div className="w-8 h-8 rounded bg-forest/10 flex items-center justify-center text-forest">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <p className="font-heading font-semibold text-[26px] text-forest tabular-nums">
            {inTransit.length}
          </p>
          <p className="text-[12px] text-forest mt-1">
            {inTransit.length === 0
              ? 'No deliveries currently in transit'
              : `${inTransit.filter(isOrderDomestic).length} road • ${inTransit.filter((o) => !isOrderDomestic(o)).length} export`}
          </p>
        </div>

        <div className="bg-white border border-hairline rounded p-5 hover-lift">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12.5px] font-medium text-ink-secondary">Completed Deliveries</span>
            <div className="w-8 h-8 rounded bg-offwhite border border-hairline flex items-center justify-center text-forest">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="font-heading font-semibold text-[26px] text-ink tabular-nums">
            {deliveredOrders.length}
          </p>
          <p className="text-[12px] text-ink-secondary mt-1">
            Out of {scopedOrders.length} total order{scopedOrders.length === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {/* 3. Action Required Priority Center */}
      <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs">
        <div className="px-6 py-4 border-b border-hairline flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle
              className={cn('w-4 h-4', totalPriorityActions > 0 ? 'text-[#7A5908]' : 'text-forest')}
            />
            <h3 className="font-heading font-semibold text-[15.5px] text-ink">
              Action Required
            </h3>
          </div>
          <span className="text-[12px] text-ink-secondary font-medium">
            {totalPriorityActions} pending item{totalPriorityActions === 1 ? '' : 's'}
          </span>
        </div>

        {totalPriorityActions === 0 ? (
          <div className="p-8 text-center bg-offwhite/40">
            <div className="w-10 h-10 rounded-full bg-sage flex items-center justify-center text-forest mx-auto mb-2.5">
              <CheckCircle2 className="w-5 h-5 stroke-[2.2]" />
            </div>
            <p className="font-heading font-semibold text-[15px] text-ink">
              All Queues Are Clear
            </p>
            <p className="text-[13px] text-ink-secondary mt-1 max-w-[480px] mx-auto">
              No pending buyer approvals, unconfirmed orders, missing export documents, or new quote inquiries right now.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-hairline">
            {/* Pending Buyer KYC Applications */}
            {pendingBuyers.map((b) => (
              <div
                key={b.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gold-soft/20 hover:bg-gold-soft/30 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge status="Pending Admin Approval" />
                    <span className="text-[13.5px] font-semibold text-ink">{b.company}</span>
                    <span className="text-ink-secondary text-[12px]">&bull; {b.country}</span>
                  </div>
                  <p className="text-[13px] text-ink-secondary">
                    New buyer onboarding application. Destination:{' '}
                    <strong className="text-ink">{b.port || b.country}</strong>. Review account details and approve portal access.
                  </p>
                  <p className="text-[11.5px] text-ink-secondary">
                    Contact: {b.contact} &bull; {b.email}
                    {b.registeredDate ? ` • Submitted ${b.registeredDate}` : ''}
                  </p>
                </div>
                <Link
                  href={`/admin/buyers/${b.id}`}
                  className="bg-forest hover:bg-forest-dark text-white text-[12.5px] font-medium px-4 py-2 rounded shrink-0 self-start sm:self-center transition-colors inline-flex items-center gap-1.5 shadow-xs"
                >
                  <span>Review Buyer</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}

            {/* Orders Pending Confirmation */}
            {pendingReview.map((o) => {
              const domestic = isOrderDomestic(o);
              return (
                <div
                  key={o.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-offwhite/50 transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge status="Pending Confirmation" />
                      <span className="text-[10.5px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-sage/60 text-forest">
                        {domestic ? 'Ghana Domestic' : 'Export'}
                      </span>
                      <span className="text-[13.5px] font-semibold text-ink">
                        {o.id} &bull; {o.buyerCompany}
                      </span>
                    </div>
                    <p className="text-[13px] text-ink-secondary">
                      {o.quantity} of <strong className="text-ink">{o.product}</strong> for delivery to{' '}
                      <strong className="text-ink">{o.destination}</strong> ({o.incoterm || o.deliveryMethod || 'Standard'}).
                    </p>
                    <p className="text-[11.5px] text-ink-secondary">
                      Order Date: {o.orderDate} &bull; Country: {o.country}
                    </p>
                  </div>
                  <Link
                    href={`/admin/orders/${o.id}`}
                    className="border border-forest text-forest hover:bg-sage/40 text-[12.5px] font-medium px-4 py-2 rounded shrink-0 self-start sm:self-center transition-colors inline-flex items-center gap-1.5"
                  >
                    <span>Review Order</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              );
            })}

            {/* Missing Export Documents (Export orders only) */}
            {missingDocsOrders.map((o) => (
              <div
                key={`doc-missing-${o.id}`}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-offwhite/50 transition-colors bg-red-50/30"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-red-700 bg-red-100 border border-red-200 px-2 py-0.5 rounded">
                      Missing Export Documents
                    </span>
                    <span className="text-[13.5px] font-semibold text-ink">
                      {o.id} &bull; {o.buyerCompany}
                    </span>
                  </div>
                  <p className="text-[13px] text-ink-secondary">
                    Export order is in <strong className="text-ink">{o.statusLabel}</strong> with no documents uploaded to the vault yet.
                  </p>
                  <p className="text-[11.5px] text-ink-secondary">
                    Destination: {o.destination} &bull; {o.product} &bull; {o.quantity}
                  </p>
                </div>
                <Link
                  href={`/admin/orders/${o.id}`}
                  className="bg-white border border-hairline hover:border-forest text-ink hover:text-forest text-[12.5px] font-medium px-4 py-2 rounded shrink-0 self-start sm:self-center transition-colors inline-flex items-center gap-1.5"
                >
                  <FileCheck className="w-3.5 h-3.5 text-forest" />
                  <span>Upload Documents</span>
                </Link>
              </div>
            ))}

            {/* New Website Quote Inquiries */}
            {marketFilter !== 'domestic' &&
              newInquiries.slice(0, 3).map((inq) => (
                <div
                  key={`inq-${inq.id}`}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-offwhite/50 transition-colors bg-sage/20"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-forest bg-sage border border-forest/30 px-2 py-0.5 rounded">
                        Quote Inquiry
                      </span>
                      <span className="text-[13.5px] font-semibold text-ink">
                        {inq.company || inq.name} &bull; {inq.country}
                      </span>
                    </div>
                    <p className="text-[13px] text-ink-secondary">
                      Interested in <strong className="text-ink">{inq.product}</strong> ({inq.quantity}{' '}
                      {inq.unit || 'Cartons'}). Requested terms: {inq.incoterm || 'Standard'}.
                    </p>
                    <p className="text-[11.5px] text-ink-secondary">
                      Contact: {inq.name} &bull; {inq.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUpdateInquiryStatus(inq.id, 'Quoted')}
                    disabled={updatingInquiryId === inq.id}
                    className="border border-forest text-forest hover:bg-forest hover:text-white text-[12.5px] font-medium px-3.5 py-2 rounded shrink-0 self-start sm:self-center transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{updatingInquiryId === inq.id ? 'Updating...' : 'Mark Quoted'}</span>
                  </button>
                </div>
              ))}
          </div>
        )}
      </div>

      {/* 4. Active Dispatch & Transit Tracker (Domestic Road + International Freight) */}
      <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs">
        <div className="px-6 py-4 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-forest" />
              <h3 className="font-heading font-semibold text-[15.5px] text-ink">
                Active Dispatches &amp; Transit Tracker
              </h3>
            </div>
            <p className="text-[12px] text-ink-secondary mt-0.5">
              Domestic road deliveries and international shipments with assigned carrier details
            </p>
          </div>
          <span className="text-[11.5px] text-forest font-medium bg-sage px-2.5 py-1 rounded border border-sage-dark shrink-0">
            {activeDispatches.length} Active Dispatch{activeDispatches.length === 1 ? '' : 'es'}
          </span>
        </div>

        {activeDispatches.length === 0 ? (
          <div className="p-8 text-center bg-offwhite/30">
            <div className="w-10 h-10 rounded-full bg-offwhite border border-hairline flex items-center justify-center text-forest mx-auto mb-2.5">
              <Truck className="w-5 h-5 stroke-[1.8]" />
            </div>
            <p className="font-heading font-semibold text-[15px] text-ink">
              No Dispatches Currently In Transit
            </p>
            <p className="text-[13px] text-ink-secondary mt-1 max-w-[460px] mx-auto mb-4">
              Orders with assigned road couriers or international freight carriers will appear here with tracking references and ETAs.
            </p>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[12.5px] font-medium px-4 py-2 rounded transition-colors"
            >
              <Package className="w-3.5 h-3.5" />
              <span>View Orders Registry</span>
            </Link>
          </div>
        ) : (
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeDispatches.map((f) => {
              const domestic = isOrderDomestic(f);
              return (
                <div
                  key={f.id}
                  className="border border-hairline rounded p-4 bg-offwhite/50 flex flex-col justify-between space-y-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-heading font-semibold text-[14px] text-forest tabular-nums truncate">
                          {f.id}
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-white border border-hairline text-ink-secondary shrink-0">
                          {domestic ? 'Domestic' : 'Export'}
                        </span>
                      </div>
                      <Badge status={f.statusLabel} />
                    </div>

                    <p className="text-[12.5px] font-semibold text-ink leading-snug flex items-center gap-1.5">
                      {domestic ? (
                        <MapPin className="w-3.5 h-3.5 text-forest shrink-0" />
                      ) : (
                        <Globe className="w-3.5 h-3.5 text-forest shrink-0" />
                      )}
                      <span className="truncate">
                        {f.destination}
                        {!domestic && f.country ? ` (${f.country})` : ''}
                      </span>
                    </p>
                    <p className="text-[11.5px] text-ink-secondary mt-1">
                      {f.buyerCompany} &bull; {f.quantity} of {f.product}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-hairline/80 space-y-1.5 text-[11.5px]">
                    <div className="flex items-center justify-between text-ink-secondary">
                      <span>{domestic ? 'Courier / Fleet:' : 'Carrier:'}</span>
                      <strong className="text-ink font-medium truncate max-w-[150px]">
                        {f.logistics?.carrier || 'Unassigned'}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between text-ink-secondary">
                      <span>{domestic ? 'Vehicle / Ref:' : 'Container / Ref:'}</span>
                      <strong className="text-ink font-medium truncate max-w-[150px] tabular-nums">
                        {f.logistics?.containerNo || f.logistics?.trackingRef || 'Pending'}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between text-ink-secondary">
                      <span>{domestic ? 'Est. Delivery:' : 'Est. Arrival (ETA):'}</span>
                      <strong className="text-ink font-medium tabular-nums">
                        {f.logistics?.eta || 'Pending'}
                      </strong>
                    </div>
                  </div>

                  <Link
                    href={`/admin/orders/${f.id}`}
                    className="w-full text-center py-1.5 bg-white hover:bg-forest hover:text-white border border-hairline text-ink text-[11.5px] font-medium rounded transition-colors block"
                  >
                    Manage Order &rarr;
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. Recent Orders + Activity Log */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 bg-white border border-hairline rounded overflow-hidden shadow-2xs">
          <div className="px-5 py-4 border-b border-hairline flex items-center justify-between">
            <div>
              <h3 className="font-heading font-semibold text-[15.5px] text-ink">
                Recent Orders
              </h3>
              <p className="text-[12px] text-ink-secondary mt-0.5">
                Latest commercial purchase orders and fulfillment status
              </p>
            </div>
            <Link
              href="/admin/orders"
              className="text-[12.5px] font-semibold text-forest hover:underline"
            >
              Manage All Orders &rarr;
            </Link>
          </div>

          {scopedOrders.length === 0 ? (
            <div className="p-10 text-center bg-offwhite/30">
              <div className="w-10 h-10 rounded-full bg-offwhite border border-hairline flex items-center justify-center text-forest mx-auto mb-2.5">
                <Package className="w-5 h-5 stroke-[1.8]" />
              </div>
              <p className="font-heading font-semibold text-[15px] text-ink">
                No Orders Yet
              </p>
              <p className="text-[13px] text-ink-secondary mt-1 max-w-[440px] mx-auto mb-4">
                Orders placed by Ghana domestic buyers or international importers will appear here.
              </p>
              <Link
                href="/admin/products/new"
                className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[12.5px] font-medium px-4 py-2 rounded transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Product</span>
              </Link>
            </div>
          ) : (
            <div>
              {/* Mobile Card View */}
              <div className="md:hidden divide-y divide-hairline">
                {scopedOrders.slice(0, 6).map((o) => {
                  const domestic = isOrderDomestic(o);
                  return (
                    <Link
                      key={o.id}
                      href={`/admin/orders/${o.id}`}
                      className="block p-4 space-y-2.5 hover:bg-offwhite/50 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-forest text-[13.5px]">{o.id}</span>
                          <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-sage/60 text-forest">
                            {domestic ? 'Ghana' : 'Export'}
                          </span>
                        </div>
                        <Badge status={o.statusLabel} />
                      </div>
                      <div>
                        <p className="font-semibold text-ink text-[14px]">{o.buyerCompany}</p>
                        <div className="text-[12px] text-ink-secondary mt-0.5 flex items-center gap-1.5 min-w-0">
                          <OrderProductSummary order={o} className="min-w-0" />
                          <span className="shrink-0">&bull;</span>
                          <span className="tabular-nums font-medium text-ink shrink-0">{o.quantity}</span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-[11.5px] pt-1 border-t border-hairline/60">
                        <span className="text-ink-secondary truncate max-w-[200px]">
                          {o.destination}
                        </span>
                        <span className="text-forest font-semibold shrink-0">Manage &rarr;</span>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-offwhite/80 border-b border-hairline text-[11px] uppercase tracking-wider text-ink-secondary">
                      <th className="py-3 px-4 font-semibold">Order ID</th>
                      <th className="py-3 px-4 font-semibold">Buyer</th>
                      <th className="py-3 px-4 font-semibold">Product</th>
                      <th className="py-3 px-4 font-semibold">Volume</th>
                      <th className="py-3 px-4 font-semibold">Destination</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {scopedOrders.slice(0, 6).map((o) => {
                      const domestic = isOrderDomestic(o);
                      return (
                        <tr key={o.id} className="hover:bg-offwhite/50 transition-colors">
                          <td className="py-3 px-4 font-medium text-forest whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <span>{o.id}</span>
                              <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-offwhite border border-hairline text-ink-secondary">
                                {domestic ? 'GH' : 'EXP'}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-ink font-medium truncate max-w-[140px]">
                            {o.buyerCompany}
                          </td>
                          <td className="py-3 px-4 text-ink-secondary max-w-[200px]">
                            <OrderProductSummary order={o} />
                          </td>
                          <td className="py-3 px-4 text-ink-secondary whitespace-nowrap tabular-nums">
                            {o.quantity}
                          </td>
                          <td className="py-3 px-4 text-ink-secondary whitespace-nowrap truncate max-w-[160px]">
                            {o.destination}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <Badge status={o.statusLabel} />
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <Link
                              href={`/admin/orders/${o.id}`}
                              className="text-[12.5px] font-medium text-forest hover:underline"
                            >
                              Manage &rarr;
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Session Activity Log */}
        <div className="xl:col-span-4 bg-white border border-hairline rounded overflow-hidden shadow-2xs">
          <div className="px-5 py-4 border-b border-hairline flex items-center justify-between">
            <div>
              <h3 className="font-heading font-semibold text-[15.5px] text-ink">
                Recent Activity
              </h3>
              <p className="text-[11.5px] text-ink-secondary">Session operations feed</p>
            </div>
          </div>

          {adminActivity.length === 0 ? (
            <div className="p-8 text-center bg-offwhite/30">
              <p className="text-[13px] font-medium text-ink">No recent session actions</p>
              <p className="text-[11.5px] text-ink-secondary mt-1">
                Buyer approvals, order milestone updates, and document uploads during this session will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-hairline max-h-[460px] overflow-y-auto">
              {adminActivity.map((act, i) => (
                <div key={i} className="p-4 text-[12.5px] hover:bg-offwhite/50 transition-colors">
                  <p className="font-medium text-ink leading-snug">{act.text}</p>
                  <p className="text-[11px] text-ink-secondary mt-1 tabular-nums">{act.time}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 6. Website Quotation Requests */}
      <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs">
        <div className="px-6 py-4 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-forest" />
            <div>
              <h3 className="font-heading font-semibold text-[15.5px] text-ink">
                Quotation Requests &amp; Inquiries
              </h3>
              <p className="text-[12px] text-ink-secondary">
                Leads submitted through the public website quotation forms
              </p>
            </div>
          </div>
          <span className="text-[11.5px] text-forest font-semibold bg-sage px-2.5 py-1 rounded border border-sage-dark shrink-0">
            {inquiries.length} Lead{inquiries.length === 1 ? '' : 's'}
          </span>
        </div>

        {inquiries.length === 0 ? (
          <div className="p-8 text-center bg-offwhite/30">
            <div className="w-10 h-10 rounded-full bg-offwhite border border-hairline flex items-center justify-center text-forest mx-auto mb-2.5">
              <Inbox className="w-5 h-5 stroke-[1.8]" />
            </div>
            <p className="font-heading font-semibold text-[15px] text-ink">
              No Inquiries Yet
            </p>
            <p className="text-[13px] text-ink-secondary mt-1 max-w-[440px] mx-auto">
              Quotation requests submitted from the public website will appear here for follow-up.
            </p>
          </div>
        ) : (
          <div>
            {/* Mobile Card View */}
            <div className="md:hidden divide-y divide-hairline">
              {inquiries.map((inq) => (
                <div key={inq.id} className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink text-[14px]">
                      {inq.company || inq.name}
                    </span>
                    <span
                      className={cn(
                        'text-[10.5px] font-semibold px-2 py-0.5 rounded border',
                        (inq.status || '').toLowerCase() === 'new' &&
                          'bg-gold-soft text-[#7A5908] border-gold/40',
                        (inq.status || '').toLowerCase() === 'quoted' &&
                          'bg-sage text-forest border-forest/30',
                        (inq.status || '').toLowerCase() === 'in review' &&
                          'bg-blue-50 text-blue-700 border-blue-200',
                        (inq.status || '').toLowerCase() === 'closed' &&
                          'bg-offwhite text-ink-secondary border-hairline'
                      )}
                    >
                      {inq.status || 'New'}
                    </span>
                  </div>

                  <div className="text-[12.5px] text-ink-secondary space-y-0.5">
                    <p className="text-forest font-medium">
                      {inq.product} &bull;{' '}
                      <span className="tabular-nums font-semibold text-ink">
                        {inq.quantity} {inq.unit || 'Cartons'}
                      </span>
                    </p>
                    <p>
                      Destination: <span className="text-ink font-medium">{inq.country}</span>{' '}
                      &bull; Terms: <span className="text-ink">{inq.incoterm || 'Standard'}</span>
                    </p>
                    <p className="text-[11.5px] text-ink-secondary/80">
                      From: {inq.name} ({inq.email})
                    </p>
                  </div>

                  <div className="pt-1.5 border-t border-hairline/60 flex items-center justify-between">
                    {(inq.status || '').toLowerCase() === 'new' ? (
                      <button
                        type="button"
                        onClick={() => handleUpdateInquiryStatus(inq.id, 'Quoted')}
                        disabled={updatingInquiryId === inq.id}
                        className="w-full text-center py-1.5 text-[12px] font-semibold text-forest bg-sage/50 hover:bg-sage border border-forest/30 rounded transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        {updatingInquiryId === inq.id ? 'Updating...' : 'Mark Quoted'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleUpdateInquiryStatus(inq.id, 'New')}
                        disabled={updatingInquiryId === inq.id}
                        className="text-[12px] font-medium text-ink-secondary hover:text-ink underline cursor-pointer"
                      >
                        Reset Status to New
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-offwhite/80 border-b border-hairline text-[11px] uppercase tracking-wider text-ink-secondary">
                    <th className="py-3 px-4 font-semibold">Contact &amp; Company</th>
                    <th className="py-3 px-4 font-semibold">Product</th>
                    <th className="py-3 px-4 font-semibold">Volume</th>
                    <th className="py-3 px-4 font-semibold">Terms</th>
                    <th className="py-3 px-4 font-semibold">Destination</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {inquiries.map((inq) => (
                    <tr key={inq.id} className="hover:bg-offwhite/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-ink">{inq.company || inq.name}</p>
                        <p className="text-[11.5px] text-ink-secondary">
                          {inq.name} &bull; {inq.email}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-forest whitespace-nowrap">
                        {inq.product}
                      </td>
                      <td className="py-3.5 px-4 text-ink tabular-nums whitespace-nowrap">
                        {inq.quantity} {inq.unit || 'Cartons'}
                      </td>
                      <td className="py-3.5 px-4 text-ink-secondary whitespace-nowrap">
                        {inq.incoterm || 'Standard'}
                      </td>
                      <td className="py-3.5 px-4 text-ink-secondary whitespace-nowrap">
                        {inq.country}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={cn(
                            'text-[11px] font-semibold px-2 py-0.5 rounded border',
                            (inq.status || '').toLowerCase() === 'new' &&
                              'bg-gold-soft text-[#7A5908] border-gold/40',
                            (inq.status || '').toLowerCase() === 'quoted' &&
                              'bg-sage text-forest border-forest/30',
                            (inq.status || '').toLowerCase() === 'in review' &&
                              'bg-blue-50 text-blue-700 border-blue-200',
                            (inq.status || '').toLowerCase() === 'closed' &&
                              'bg-offwhite text-ink-secondary border-hairline'
                          )}
                        >
                          {inq.status || 'New'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {(inq.status || '').toLowerCase() === 'new' ? (
                          <button
                            type="button"
                            onClick={() => handleUpdateInquiryStatus(inq.id, 'Quoted')}
                            disabled={updatingInquiryId === inq.id}
                            className="text-[12px] font-medium text-forest hover:bg-sage/50 border border-forest/40 px-2.5 py-1 rounded transition-colors disabled:opacity-50 cursor-pointer"
                          >
                            {updatingInquiryId === inq.id ? 'Updating...' : 'Mark Quoted'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleUpdateInquiryStatus(inq.id, 'New')}
                            disabled={updatingInquiryId === inq.id}
                            className="text-[12px] font-medium text-ink-secondary hover:text-ink underline cursor-pointer"
                          >
                            Reset
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
