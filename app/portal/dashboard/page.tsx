'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePlatformStore } from '@/lib/store';
import { Badge } from '@/components/ui/Badge';
import {
  OrderProductSummary,
  getOrderProductDisplay,
} from '@/components/orders/OrderProductSummary';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import { getBuyerCapabilities, resolveOrderFulfillment } from '@/lib/buyer-capabilities';
import { DEFAULT_CONTACT_INFO } from '@/lib/default-content';
import {
  FileText,
  Package,
  Truck,
  CreditCard,
  CheckCircle,
  ArrowRight,
  Download,
  Clock,
  MapPin,
  Building2,
  Phone,
  Mail,
  ArrowUpRight,
  RefreshCw,
  Globe,
} from 'lucide-react';

export default function BuyerDashboardPage() {
  const { user, orders, documents, buyers, siteContent, syncFromBackend } =
    usePlatformStore();
  const { showToast } = useToast();
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    syncFromBackend();
  }, [syncFromBackend]);

  const handleManualSync = async () => {
    setSyncing(true);
    try {
      await syncFromBackend(true);
      showToast('Dashboard synchronized.');
    } finally {
      setSyncing(false);
    }
  };

  const matchedBuyer = buyers.find(
    (b) => (user.buyerId && b.id === user.buyerId) || (user.email && b.email === user.email)
  );
  const caps = getBuyerCapabilities(matchedBuyer);
  const isDomesticBuyer = caps.isDomestic;

  const companyName = caps.isIndividual
    ? matchedBuyer?.contact || user.name || 'Buyer Account'
    : matchedBuyer?.company || user.company || user.name || 'Buyer Account';
  const buyerLocation = isDomesticBuyer
    ? [matchedBuyer?.city, matchedBuyer?.region].filter(Boolean).join(', ') || 'Ghana'
    : matchedBuyer?.port || matchedBuyer?.country || 'International';

  const activeBuyerId = matchedBuyer?.id || user.buyerId;
  const myOrders = orders.filter((o) =>
    activeBuyerId
      ? o.buyerId === activeBuyerId
      : Boolean(user.company && o.buyerCompany === user.company)
  );

  const myDocs = documents
    .filter((d) => activeBuyerId && d.buyerId === activeBuyerId)
    .slice(0, 4);

  const nonCancelledOrders = myOrders.filter(
    (o) => (o.statusLabel || '').trim().toLowerCase() !== 'cancelled'
  );
  const activeOrdersCount = nonCancelledOrders.filter((o) => o.statusLabel !== 'Delivered').length;
  const inTransitCount = nonCancelledOrders.filter(
    (o) => o.statusLabel === 'In Transit' || o.statusLabel === 'Dispatched'
  ).length;
  const pendingPayCount = nonCancelledOrders.filter((o) => o.paymentStatus !== 'Paid in Full').length;
  const completedCount = nonCancelledOrders.filter((o) => o.statusLabel === 'Delivered').length;

  const spotlight =
    nonCancelledOrders.find((o) => o.statusLabel === 'In Transit' || o.statusLabel === 'Dispatched') ||
    nonCancelledOrders.find((o) => o.statusLabel !== 'Delivered') ||
    nonCancelledOrders[0];

  const spotlightProfile = spotlight
    ? resolveOrderFulfillment(spotlight, matchedBuyer)
    : null;
  const spotlightStages = spotlightProfile ? spotlightProfile.milestones : caps.milestones;
  const spotlightIdx = spotlight
    ? Math.min(spotlightStages.length - 1, Math.max(0, spotlight.milestoneIndex || 0))
    : 0;

  const contactInfo = {
    ...DEFAULT_CONTACT_INFO,
    ...(siteContent?.contact_info?.content_data || {}),
  };
  const supportEmail = contactInfo.supportEmail || contactInfo.email || 'support@nyulifoods.com';
  const supportPhone = contactInfo.phone || contactInfo.phoneWhatsApp || '';

  const handleDownload = async (docId: string, docName: string) => {
    try {
      await api.documents.download(docId, docName);
      showToast(`Downloaded ${docName}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to download document.';
      showToast(msg, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Account Overview Header */}
      <div className="bg-white border border-hairline rounded p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-forest bg-sage px-2 py-0.5 rounded">
                {caps.tierLabel}
              </span>
              {matchedBuyer?.pendingUpgradeType && (
                <span className="text-[11px] font-semibold text-[#7A5908] bg-gold-soft border border-gold/40 px-2 py-0.5 rounded">
                  Export Company Upgrade Pending Review
                </span>
              )}
              <span className="text-[12.5px] font-semibold text-ink flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-forest" />
                {companyName}
              </span>
              <span className="text-[12px] text-ink-secondary flex items-center gap-1">
                {isDomesticBuyer ? (
                  <MapPin className="w-3.5 h-3.5 text-forest" />
                ) : (
                  <Globe className="w-3.5 h-3.5 text-forest" />
                )}
                {buyerLocation}
              </span>
            </div>

            <h1 className="font-heading font-semibold text-[22px] sm:text-[25px] text-ink leading-tight">
              Buyer Dashboard
            </h1>
            <p className="text-[13.5px] text-ink-secondary">
              Signed in as <strong className="text-ink">{user.name || user.email}</strong> &bull;{' '}
              {isDomesticBuyer
                ? caps.isIndividual
                  ? 'Order fresh and frozen produce, track Ghana deliveries, and download receipts.'
                  : 'Place wholesale orders, track road deliveries, and access invoices.'
                : caps.isIndividual
                ? 'Order small-lot produce for air express delivery, track parcels, and access air receipts.'
                : 'Manage purchase orders, track freight milestones, and access trade documents.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleManualSync}
              disabled={syncing}
              className="text-[12.5px] font-medium text-ink hover:text-forest border border-hairline bg-white hover:bg-offwhite px-3.5 py-2 rounded transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-forest' : 'text-forest'}`} />
              <span>{syncing ? 'Syncing...' : 'Refresh'}</span>
            </button>
            <Link
              href="/portal/documents"
              className="text-[12.5px] font-medium text-ink hover:text-forest border border-hairline bg-white hover:bg-offwhite px-3.5 py-2 rounded transition-colors inline-flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5 text-forest" />
              <span>Documents</span>
            </Link>
            <Link
              href="/portal/catalog"
              className="bg-forest hover:bg-forest-dark text-white text-[12.5px] font-medium px-4 py-2 rounded transition-colors inline-flex items-center gap-1.5 shadow-xs"
            >
              <Package className="w-3.5 h-3.5" />
              <span>New Order</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 2. Four Core KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-hairline rounded p-5 hover-lift">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12.5px] font-medium text-ink-secondary">Active Orders</span>
            <div className="w-8 h-8 rounded bg-forest/10 flex items-center justify-center text-forest">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <p className="font-heading font-semibold text-[26px] text-ink tabular-nums">
            {activeOrdersCount}
          </p>
          <p className="text-[12px] text-ink-secondary mt-1">
            Confirmed, in preparation, or in transit
          </p>
        </div>

        <div className="bg-white border border-hairline rounded p-5 hover-lift">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12.5px] font-medium text-ink-secondary">In Transit</span>
            <div className="w-8 h-8 rounded bg-gold/15 flex items-center justify-center text-forest-dark">
              <Truck className="w-4 h-4 text-forest" />
            </div>
          </div>
          <p className="font-heading font-semibold text-[26px] text-ink tabular-nums">
            {inTransitCount}
          </p>
          <p className="text-[12px] text-ink-secondary mt-1">
            {isDomesticBuyer
              ? 'Orders currently out for delivery'
              : caps.isIndividual
              ? 'Air parcels currently en route'
              : 'Shipments currently en route'}
          </p>
        </div>

        <div className="bg-white border border-hairline rounded p-5 hover-lift">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12.5px] font-medium text-ink-secondary">Pending Payment</span>
            <div className="w-8 h-8 rounded bg-offwhite border border-hairline flex items-center justify-center text-ink-secondary">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <p className="font-heading font-semibold text-[26px] text-ink tabular-nums">
            {pendingPayCount}
          </p>
          <p className="text-[12px] text-ink-secondary mt-1">
            {pendingPayCount === 0
              ? 'All order invoices settled'
              : `Order${pendingPayCount === 1 ? '' : 's'} with balance due (${isDomesticBuyer ? 'GHS' : 'USD'})`}
          </p>
        </div>

        <div className="bg-white border border-hairline rounded p-5 hover-lift">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12.5px] font-medium text-ink-secondary">Delivered</span>
            <div className="w-8 h-8 rounded bg-forest/10 flex items-center justify-center text-forest">
              <CheckCircle className="w-4 h-4" />
            </div>
          </div>
          <p className="font-heading font-semibold text-[26px] text-ink tabular-nums">
            {completedCount}
          </p>
          <p className="text-[12px] text-ink-secondary mt-1">Completed and received</p>
        </div>
      </div>

      {myOrders.length === 0 ? (
        /* Empty State for New Buyers */
        <div className="bg-white border border-hairline rounded p-12 text-center">
          <div className="w-12 h-12 rounded-full bg-sage text-forest mx-auto flex items-center justify-center mb-4">
            <Package className="w-6 h-6" />
          </div>
          <h3 className="font-heading font-semibold text-[18px] text-ink mb-1.5">
            You haven&rsquo;t placed an order yet
          </h3>
          <p className="text-[14px] text-ink-secondary max-w-[440px] mx-auto mb-6 leading-relaxed">
            Browse our available Ghanaian agricultural produce, review packaging specifications, and submit your first wholesale order.
          </p>
          <Link
            href="/portal/catalog"
            className="inline-flex items-center gap-2 bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-5 py-2.5 rounded transition-colors"
          >
            <span>Browse Product Catalog</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <>
          {/* 3. Active Order Spotlight */}
          {spotlight && (
            <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs">
              <div className="p-5 sm:p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-hairline">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-forest bg-sage px-2 py-0.5 rounded">
                        {spotlightProfile?.isDepotPickup
                          ? 'Active Depot Pickup'
                          : spotlightProfile?.isDomestic
                          ? 'Active Domestic Delivery'
                          : spotlightProfile?.isAirParcel
                          ? 'Active Air Express Parcel'
                          : 'Active Export Consignment'}
                      </span>
                      <Badge status={spotlight.statusLabel} />
                      {(spotlight.deliveryMethod || spotlight.incoterm) && (
                        <span className="text-ink-secondary text-[12px]">
                          {spotlight.deliveryMethod || spotlight.incoterm}
                        </span>
                      )}
                    </div>

                    <h3 className="font-heading font-semibold text-[19px] sm:text-[20px] text-ink flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span>{spotlight.id}</span>
                      <span className="text-ink-muted">&bull;</span>
                      <span>
                        {(() => {
                          const display = getOrderProductDisplay(spotlight);
                          return display.extraCount > 0
                            ? `${display.primary} + ${display.extraCount} more`
                            : display.primary;
                        })()}
                      </span>
                      <span className="text-[14px] font-normal text-ink-secondary">
                        ({spotlight.quantity})
                      </span>
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-secondary pt-0.5">
                      <span className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-forest" />
                        {spotlightProfile?.destinationLabel || 'Destination'}:{' '}
                        <strong className="text-ink">{spotlight.destination}</strong>
                      </span>
                      {spotlight.logistics?.eta && (
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-forest" />
                          {spotlightProfile?.etaLabel || 'Est. Arrival'}:{' '}
                          <strong className="text-forest tabular-nums">{spotlight.logistics.eta}</strong>
                        </span>
                      )}
                    </div>
                  </div>

                  <Link
                    href={`/portal/orders/${spotlight.id}`}
                    className="bg-forest hover:bg-forest-dark text-white text-[13px] font-medium px-4 py-2.5 rounded shrink-0 self-start md:self-center transition-colors inline-flex items-center gap-1.5 shadow-xs"
                  >
                    <span>Track Order</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>

                {/* Real Logistics Details Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
                  <div className="p-3 bg-offwhite border border-hairline rounded text-[12px]">
                    <span className="text-ink-secondary block text-[11px] uppercase tracking-wider">
                      {spotlightProfile?.carrierLabel || 'Carrier'}
                    </span>
                    <strong className="text-ink font-semibold block truncate mt-0.5">
                      {spotlight.logistics?.carrier || 'Pending Assignment'}
                    </strong>
                  </div>
                  <div className="p-3 bg-offwhite border border-hairline rounded text-[12px]">
                    <span className="text-ink-secondary block text-[11px] uppercase tracking-wider">
                      {spotlightProfile?.unitIdLabel || 'Container / Ref'}
                    </span>
                    <strong className="text-ink font-semibold tabular-nums block truncate mt-0.5">
                      {spotlight.logistics?.containerNo ||
                        spotlight.logistics?.trackingRef ||
                        'Pending'}
                    </strong>
                  </div>
                  <div className="p-3 bg-offwhite border border-hairline rounded text-[12px]">
                    <span className="text-ink-secondary block text-[11px] uppercase tracking-wider">
                      Payment Status
                    </span>
                    <strong className="text-ink font-semibold block truncate mt-0.5">
                      {spotlight.paymentStatus}
                    </strong>
                  </div>
                  <div className="p-3 bg-offwhite border border-hairline rounded text-[12px]">
                    <span className="text-ink-secondary block text-[11px] uppercase tracking-wider">
                      {spotlightProfile?.etaLabel || 'Est. Arrival'}
                    </span>
                    <strong className="text-ink font-semibold tabular-nums block truncate mt-0.5">
                      {spotlight.logistics?.eta || 'Pending Schedule'}
                    </strong>
                  </div>
                </div>

                {/* Horizontal Fulfillment Progress Pipeline */}
                <div className="pt-6">
                  <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-secondary mb-3">
                    {spotlightProfile?.stepperTitle || 'Fulfillment Progress'}
                  </p>
                  <div
                    className={`grid grid-cols-1 gap-2.5 ${
                      spotlightStages.length === 5 ? 'sm:grid-cols-5' : 'sm:grid-cols-3 lg:grid-cols-6'
                    }`}
                  >
                    {spotlightStages.map((stage, i) => {
                      const done = i < spotlightIdx;
                      const curr = i === spotlightIdx;
                      return (
                        <div
                          key={stage}
                          className={`p-3 rounded border transition-colors ${
                            curr
                              ? 'border-forest bg-sage/50 shadow-2xs'
                              : done
                              ? 'border-sage-dark bg-sage/75'
                              : 'border-hairline bg-offwhite/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span
                              className={`text-[10.5px] font-semibold uppercase tracking-wider ${
                                curr || done ? 'text-forest' : 'text-ink-secondary'
                              }`}
                            >
                              0{i + 1}
                            </span>
                            {done && <CheckCircle className="w-3.5 h-3.5 text-forest shrink-0" />}
                          </div>
                          <p
                            className={`text-[12px] font-medium leading-snug ${
                              curr || done ? 'text-ink' : 'text-ink-secondary'
                            }`}
                          >
                            {stage}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4. Recent Orders + Support Desk & Documents */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <div className="xl:col-span-8 bg-white border border-hairline rounded overflow-hidden shadow-2xs">
              <div className="px-5 py-4 border-b border-hairline flex items-center justify-between">
                <div>
                  <h3 className="font-heading font-semibold text-[15.5px] text-ink">
                    Recent Orders
                  </h3>
                  <p className="text-[12px] text-ink-secondary mt-0.5">
                    Your latest purchase orders and delivery statuses
                  </p>
                </div>
                <Link
                  href="/portal/orders"
                  className="text-[12.5px] font-semibold text-forest hover:underline"
                >
                  View All Orders &rarr;
                </Link>
              </div>

              {/* Mobile Card List */}
              <div className="md:hidden divide-y divide-hairline">
                {myOrders.slice(0, 5).map((o) => (
                  <div key={o.id} className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-forest text-[13.5px]">{o.id}</span>
                      <Badge status={o.statusLabel} />
                    </div>
                    <div>
                      <div className="font-medium text-ink text-[14px]">
                        <OrderProductSummary order={o} />
                      </div>
                      <p className="text-[12px] text-ink-secondary mt-0.5">
                        Volume: <span className="tabular-nums font-medium text-ink">{o.quantity}</span>{' '}
                        &bull; Destination: <span className="text-ink">{o.destination}</span>
                      </p>
                    </div>
                    <Link
                      href={`/portal/orders/${o.id}`}
                      className="w-full inline-flex items-center justify-center gap-1 text-[12px] font-semibold text-forest bg-sage/40 hover:bg-sage py-1.5 rounded transition-colors"
                    >
                      <span>View Order Details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-offwhite/80 border-b border-hairline text-[11px] uppercase tracking-wider text-ink-secondary">
                      <th className="py-3 px-4 font-semibold">Order ID</th>
                      <th className="py-3 px-4 font-semibold">Product</th>
                      <th className="py-3 px-4 font-semibold">Volume</th>
                      <th className="py-3 px-4 font-semibold">Destination</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {myOrders.slice(0, 5).map((o) => (
                      <tr key={o.id} className="hover:bg-offwhite/50 transition-colors">
                        <td className="py-3.5 px-4 font-medium text-forest whitespace-nowrap">
                          {o.id}
                        </td>
                        <td className="py-3.5 px-4 text-ink font-medium max-w-[230px]">
                          <OrderProductSummary order={o} />
                        </td>
                        <td className="py-3.5 px-4 text-ink-secondary whitespace-nowrap tabular-nums">
                          {o.quantity}
                        </td>
                        <td className="py-3.5 px-4 text-ink-secondary whitespace-nowrap">
                          {o.destination}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <Badge status={o.statusLabel} />
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <Link
                            href={`/portal/orders/${o.id}`}
                            className="text-[12.5px] font-medium text-forest hover:underline"
                          >
                            Details
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right 4 Cols: Operations Support Desk + Document Vault */}
            <div className="xl:col-span-4 space-y-6">
              <div className="bg-white border border-hairline rounded p-5 shadow-2xs space-y-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-forest">
                    NYULI Support Desk
                  </span>
                  <h3 className="font-heading font-semibold text-[16px] text-ink mt-0.5">
                    Orders &amp; Logistics Support
                  </h3>
                  <p className="text-[12px] text-ink-secondary">
                    {isDomesticBuyer
                      ? 'Domestic wholesale & cold-chain delivery assistance'
                      : 'International export orders & documentation assistance'}
                  </p>
                </div>

                <div className="space-y-2 text-[12.5px] pt-2 border-t border-hairline text-ink-secondary">
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-forest shrink-0" />
                    <a
                      href={`mailto:${supportEmail}`}
                      className="text-ink hover:text-forest transition-colors truncate"
                    >
                      {supportEmail}
                    </a>
                  </div>
                  {supportPhone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-forest shrink-0" />
                      <a
                        href={`tel:${supportPhone}`}
                        className="text-ink hover:text-forest transition-colors"
                      >
                        {supportPhone}
                      </a>
                    </div>
                  )}
                </div>

                <a
                  href={`mailto:${supportEmail}?subject=${encodeURIComponent(`Order Support — ${companyName}`)}`}
                  className="w-full bg-offwhite hover:bg-forest hover:text-white text-ink text-[12.5px] font-medium py-2 rounded border border-hairline transition-colors text-center block"
                >
                  Contact Support Desk
                </a>
              </div>

              <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs">
                <div className="px-5 py-4 border-b border-hairline flex items-center justify-between">
                  <div>
                    <h3 className="font-heading font-semibold text-[15px] text-ink">
                      Documents
                    </h3>
                    <p className="text-[11.5px] text-ink-secondary">
                      {isDomesticBuyer ? 'Invoices & delivery records' : 'Invoices & export certificates'}
                    </p>
                  </div>
                  <Link
                    href="/portal/documents"
                    className="text-[12px] font-semibold text-forest hover:underline"
                  >
                    View All &rarr;
                  </Link>
                </div>

                <div className="divide-y divide-hairline">
                  {myDocs.length === 0 ? (
                    <p className="p-5 text-[12.5px] text-ink-secondary">
                      No documents issued for this account yet.
                    </p>
                  ) : (
                    myDocs.map((d) => (
                      <div key={d.id} className="px-5 py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium text-ink truncate">{d.type}</p>
                          <p className="text-[11.5px] text-ink-secondary tabular-nums">
                            {d.orderId} &bull; {d.date}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDownload(d.id, d.name)}
                          className="inline-flex items-center gap-1 text-[11.5px] font-medium text-forest border border-hairline hover:border-forest px-2.5 py-1 rounded shrink-0 transition-colors bg-white hover:bg-offwhite cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          <span>Download</span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
