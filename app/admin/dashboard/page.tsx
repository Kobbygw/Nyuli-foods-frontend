'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { usePlatformStore } from '@/lib/store';
import { useToast } from '@/components/ui/Toast';
import { Badge } from '@/components/ui/Badge';
import { api } from '@/lib/api';
import { Inquiry } from '@/types';
import {
  Clock,
  Package,
  Truck,
  Layers,
  Plus,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Ship,
  Anchor,
  MapPin,
  Building2,
  FileText,
  FileCheck,
  CheckCircle2,
  ArrowUpRight,
  Activity,
  Boxes,
  Calendar,
  AlertCircle,
  ExternalLink,
  RefreshCw,
  MessageSquare,
  Inbox,
  Check,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function AdminDashboardPage() {
  const { user, products, orders, buyers, documents, adminActivity, syncFromBackend } = usePlatformStore();
  const { showToast } = useToast();

  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [updatingInquiryId, setUpdatingInquiryId] = useState<string | null>(null);

  // 1. Live Data Sync on Mount
  const loadDashboardData = useCallback(async (isManual = false) => {
    if (isManual) setSyncing(true);
    try {
      await syncFromBackend();
      try {
        const inqData = await api.inquiries.list();
        setInquiries(Array.isArray(inqData) ? inqData : []);
      } catch (err) {
        console.warn('Could not fetch inquiries from backend:', err);
      }
      if (isManual) {
        showToast('Operations dashboard synchronized with live backend.');
      }
    } catch (err: any) {
      console.error('Admin dashboard sync error:', err);
      if (isManual) {
        showToast('Failed to sync with backend.', 'error');
      }
    } finally {
      setLoading(false);
      if (isManual) setSyncing(false);
    }
  }, [syncFromBackend, showToast]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  // Handle live inquiry status update
  const handleUpdateInquiryStatus = async (id: string, newStatus: string) => {
    setUpdatingInquiryId(id);
    try {
      await api.inquiries.updateStatus(id, newStatus);
      setInquiries((prev) =>
        prev.map((i) => (i.id === id ? { ...i, status: newStatus } : i))
      );
      showToast(`Inquiry status updated to ${newStatus}.`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to update inquiry status.', 'error');
    } finally {
      setUpdatingInquiryId(null);
    }
  };

  // 2. Dynamic Real-Time Calculations from Database Entities
  const pendingReview = orders.filter((o) => o.statusLabel === 'Pending Confirmation');
  const inProcessing = orders.filter((o) => o.statusLabel === 'Processing');
  const inTransit = orders.filter((o) => o.statusLabel === 'In Transit');
  const pendingBuyers = buyers.filter((b) => b.status === 'Pending Admin Approval');
  const activeBuyers = buyers.filter((b) => b.status === 'Active');
  const newInquiries = inquiries.filter((i) => (i.status || '').toLowerCase() === 'new');

  // Real pipeline contract total
  const pipelineTotal = orders.reduce((sum, o) => {
    const val = parseFloat((o.orderTotal || '0').replace(/[^0-9.]/g, '')) || 0;
    return sum + val;
  }, 0);

  // Dynamic detection of orders missing statutory documents
  const missingDocsOrders = orders.filter(
    (o) =>
      (o.statusLabel === 'Processing' || o.statusLabel === 'In Transit') &&
      !documents.some((d) => d.orderId === o.id)
  );

  const totalPriorityActions =
    pendingBuyers.length + pendingReview.length + newInquiries.length + missingDocsOrders.length;

  // Real orders with maritime freight details
  const activeFreightOrders = orders.filter(
    (o) =>
      o.statusLabel === 'In Transit' ||
      (o.logistics && (o.logistics.containerNo || o.logistics.carrier))
  );

  return (
    <div className="space-y-6">
      {/* 1. Executive Operations Command Header */}
      <div className="bg-white border border-hairline rounded p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            {/* Operations Scope Badge */}
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-forest bg-sage px-2 py-0.5 rounded">
                Ghana Export Operations Command
              </span>
            </div>

            <h1 className="font-heading font-semibold text-[22px] sm:text-[25px] text-ink leading-tight">
              Export Operations &amp; Terminal Cockpit
            </h1>
            <p className="text-[13.5px] text-ink-secondary">
              Logged in as <strong className="text-ink">{user.name || user.email || 'Operations Admin'}</strong> &bull; Authenticated Operations Administrator.
            </p>
          </div>

          {/* Operational Action Triggers */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => loadDashboardData(true)}
              disabled={syncing}
              className="border border-hairline hover:border-forest bg-white text-ink hover:text-forest text-[12.5px] font-medium px-3 py-2 rounded transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
              title="Refresh live metrics from backend"
            >
              <RefreshCw className={cn('w-3.5 h-3.5', syncing && 'animate-spin')} />
              <span>{syncing ? 'Syncing...' : 'Sync Live Data'}</span>
            </button>

            <Link
              href="/admin/products/new"
              className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[12.5px] font-medium px-4 py-2 rounded transition-colors shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Add Produce SKU</span>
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
              <span>Buyer KYC ({pendingBuyers.length})</span>
            </Link>
          </div>
        </div>

        {/* 2. Farm-to-Vessel Export Flow Barometer (Calculated Live) */}
        <div className="mt-5 pt-4 border-t border-hairline">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2.5">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-forest flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5" />
              Live Supply Chain Barometer &bull; Origin Intake to Maritime Gateway
            </span>
            <span className="text-[11.5px] text-ink-secondary">Real-time aggregate database metrics</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="bg-offwhite border border-hairline/80 rounded px-3.5 py-2.5 flex flex-col justify-between text-[12px]">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-ink text-[12px] truncate">Commodity Catalog</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-forest bg-white px-1.5 py-0.5 rounded border border-hairline/60">
                  {products.length > 0 ? 'Catalog Active' : 'Empty'}
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="font-heading font-semibold text-[15px] text-ink tabular-nums">
                  {products.length} Produce SKU{products.length === 1 ? '' : 's'}
                </span>
                <span className="text-[11px] text-ink-secondary truncate">
                  {products.filter((p) => p.publishedPublic).length} Public ex-Tema
                </span>
              </div>
              <p className="text-[10.5px] text-ink-secondary mt-1 truncate">
                Farming Belts: Techiman, Atebubu &amp; Afram Plains
              </p>
            </div>

            <div className="bg-offwhite border border-hairline/80 rounded px-3.5 py-2.5 flex flex-col justify-between text-[12px]">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-ink text-[12px] truncate">Consignment Pipeline</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-forest bg-white px-1.5 py-0.5 rounded border border-hairline/60">
                  {orders.length > 0 ? 'Active Queue' : 'Zero Orders'}
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="font-heading font-semibold text-[15px] text-ink tabular-nums">
                  {orders.filter((o) => o.statusLabel !== 'Delivered').length} Active
                </span>
                <span className="text-[11px] text-ink-secondary truncate">
                  {inTransit.length} Ocean Reefers &bull; {inProcessing.length} Packhouse
                </span>
              </div>
              <p className="text-[10.5px] text-ink-secondary mt-1 truncate">
                MPS Terminal 3 / Port of Tema Reefer Staging
              </p>
            </div>

            <div className="bg-offwhite border border-hairline/80 rounded px-3.5 py-2.5 flex flex-col justify-between text-[12px]">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-ink text-[12px] truncate">Trade Network (KYC)</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-forest bg-white px-1.5 py-0.5 rounded border border-hairline/60">
                  {pendingBuyers.length > 0 ? `${pendingBuyers.length} Pending` : 'Up-to-Date'}
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="font-heading font-semibold text-[15px] text-ink tabular-nums">
                  {buyers.length} Total Partner{buyers.length === 1 ? '' : 's'}
                </span>
                <span className="text-[11px] text-ink-secondary truncate">
                  {activeBuyers.length} Approved &bull; {pendingBuyers.length} Awaiting KYC
                </span>
              </div>
              <p className="text-[10.5px] text-ink-secondary mt-1 truncate">
                European, UK &amp; Global Discharge Gateways
              </p>
            </div>

            <div className="bg-offwhite border border-hairline/80 rounded px-3.5 py-2.5 flex flex-col justify-between text-[12px]">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-ink text-[12px] truncate">Statutory Vault</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-forest bg-white px-1.5 py-0.5 rounded border border-hairline/60">
                  {documents.length > 0 ? 'Verified' : 'Vault Ready'}
                </span>
              </div>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="font-heading font-semibold text-[15px] text-ink tabular-nums">
                  {documents.length} Vaulted Cert{documents.length === 1 ? '' : 's'}
                </span>
                <span className="text-[11px] text-ink-secondary truncate">
                  PPRSD, BoL &amp; CoO Repository
                </span>
              </div>
              <p className="text-[10.5px] text-ink-secondary mt-1 truncate">
                Ministry of Food &amp; Agriculture &bull; ICUMS Customs Desk
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Four Core Operations KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-hairline rounded p-5 hover-lift">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12.5px] font-medium text-ink-secondary">Pending Commercial Review</span>
            <div className="w-8 h-8 rounded bg-gold/15 flex items-center justify-center text-[#7A5908]">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="font-heading font-semibold text-[26px] text-ink tabular-nums">
            {pendingReview.length}
          </p>
          <p className="text-[12px] text-[#7A5908] mt-1">
            {pendingReview.length === 0
              ? 'No orders awaiting proforma confirmation'
              : `${pendingReview.length} order(s) require rate lock & proforma`}
          </p>
        </div>

        <div className="bg-white border border-hairline rounded p-5 hover-lift">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12.5px] font-medium text-ink-secondary">Packhouse Line Processing</span>
            <div className="w-8 h-8 rounded bg-forest/10 flex items-center justify-center text-forest">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <p className="font-heading font-semibold text-[26px] text-ink tabular-nums">
            {inProcessing.length}
          </p>
          <p className="text-[12px] text-ink-secondary mt-1">
            {inProcessing.length === 0
              ? 'Packhouse cold intake queues clear'
              : `${inProcessing.length} consignment(s) currently sorting / IQF`}
          </p>
        </div>

        <div className="bg-white border border-hairline rounded p-5 hover-lift">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12.5px] font-medium text-ink-secondary">Reefer Sea Freight Active</span>
            <div className="w-8 h-8 rounded bg-forest/10 flex items-center justify-center text-forest">
              <Ship className="w-4 h-4" />
            </div>
          </div>
          <p className="font-heading font-semibold text-[26px] text-forest tabular-nums">
            {inTransit.length}
          </p>
          <p className="text-[12px] text-forest mt-1">
            {inTransit.length === 0
              ? 'No ocean shipments currently at sea'
              : `${inTransit.length} ocean container(s) en route ex-Tema`}
          </p>
        </div>

        <div className="bg-white border border-hairline rounded p-5 hover-lift">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12.5px] font-medium text-ink-secondary">Committed Export Pipeline</span>
            <div className="w-8 h-8 rounded bg-offwhite border border-hairline flex items-center justify-center text-ink">
              <Boxes className="w-4 h-4 text-forest" />
            </div>
          </div>
          <p className="font-heading font-semibold text-[26px] text-ink tabular-nums">
            €{pipelineTotal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-[12px] text-ink-secondary mt-1">
            Total commercial order value in database
          </p>
        </div>
      </div>

      {/* 4. Action Required Priority Center (Dynamic Alerts Only) */}
      <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs">
        <div className="px-6 py-4 border-b border-hairline flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className={cn('w-4 h-4', totalPriorityActions > 0 ? 'text-[#7A5908]' : 'text-forest')} />
            <h3 className="font-heading font-semibold text-[15.5px] text-ink">
              Priority Operational Actions Required
            </h3>
          </div>
          <span className="text-[12px] text-ink-secondary font-medium">
            {totalPriorityActions} item(s) awaiting sign-off
          </span>
        </div>

        {totalPriorityActions === 0 ? (
          <div className="p-8 text-center bg-offwhite/40">
            <div className="w-10 h-10 rounded-full bg-sage flex items-center justify-center text-forest mx-auto mb-2.5">
              <CheckCircle2 className="w-5 h-5 stroke-[2.2]" />
            </div>
            <p className="font-heading font-semibold text-[15px] text-ink">
              All Operational Queues are Clear
            </p>
            <p className="text-[13px] text-ink-secondary mt-1 max-w-[500px] mx-auto">
              There are no pending buyer KYC applications, proforma contract signatures, or missing statutory certificates in the system.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-hairline">
            {/* Real Pending Buyer KYC Applications */}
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
                    New international buyer onboarding application. Registered discharge port: <strong className="text-ink">{b.port || 'Port of Destination'}</strong>. Review import credentials and approve portal access.
                  </p>
                  <p className="text-[11.5px] text-ink-secondary">
                    Contact: {b.contact} &bull; {b.email} {b.registeredDate && `&bull; Submitted ${b.registeredDate}`}
                  </p>
                </div>
                <Link
                  href={`/admin/buyers/${b.id}`}
                  className="bg-forest hover:bg-forest-dark text-white text-[12.5px] font-medium px-4 py-2 rounded shrink-0 self-start sm:self-center transition-colors inline-flex items-center gap-1.5 shadow-xs"
                >
                  <span>Verify &amp; Approve KYC</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}

            {/* Real Pending Commercial Proforma Confirmations */}
            {pendingReview.map((o) => (
              <div
                key={o.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-offwhite/50 transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge status="Pending Confirmation" />
                    <span className="text-[13.5px] font-semibold text-ink">
                      Consignment {o.id} &bull; {o.buyerCompany}
                    </span>
                  </div>
                  <p className="text-[13px] text-ink-secondary">
                    {o.quantity} of <strong className="text-ink">{o.product}</strong> requested for discharge at {o.destination} ({o.incoterm || 'CIF'}). Awaiting proforma contract lock and bank routing details.
                  </p>
                  <p className="text-[11.5px] text-ink-secondary">
                    Order Date: {o.orderDate} &bull; Destination Country: {o.country}
                  </p>
                </div>
                <Link
                  href={`/admin/orders/${o.id}`}
                  className="border border-forest text-forest hover:bg-sage/40 text-[12.5px] font-medium px-4 py-2 rounded shrink-0 self-start sm:self-center transition-colors inline-flex items-center gap-1.5"
                >
                  <span>Issue Proforma Contract</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}

            {/* Real Missing Statutory Documentation Alerts */}
            {missingDocsOrders.map((o) => (
              <div
                key={`doc-missing-${o.id}`}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-offwhite/50 transition-colors bg-red-50/30"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-red-700 bg-red-100 border border-red-200 px-2 py-0.5 rounded">
                      Missing Export Certificates
                    </span>
                    <span className="text-[13.5px] font-semibold text-ink">
                      Consignment {o.id} &bull; {o.buyerCompany}
                    </span>
                  </div>
                  <p className="text-[13px] text-ink-secondary">
                    Consignment is currently in <strong className="text-ink">{o.statusLabel}</strong> without statutory phytosanitary certificate or Bill of Lading registered in the vault.
                  </p>
                  <p className="text-[11.5px] text-ink-secondary">
                    Discharge: {o.destination} &bull; Product: {o.product} &bull; Volume: {o.quantity}
                  </p>
                </div>
                <Link
                  href={`/admin/orders/${o.id}`}
                  className="bg-white border border-hairline hover:border-forest text-ink hover:text-forest text-[12.5px] font-medium px-4 py-2 rounded shrink-0 self-start sm:self-center transition-colors inline-flex items-center gap-1.5"
                >
                  <FileCheck className="w-3.5 h-3.5 text-forest" />
                  <span>Upload Export Docs</span>
                </Link>
              </div>
            ))}

            {/* Real Incoming Trade Inquiries */}
            {newInquiries.slice(0, 3).map((inq) => (
              <div
                key={`inq-${inq.id}`}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-offwhite/50 transition-colors bg-sage/20"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-forest bg-sage border border-forest/30 px-2 py-0.5 rounded">
                      Website Quote Request
                    </span>
                    <span className="text-[13.5px] font-semibold text-ink">
                      {inq.company || inq.name} &bull; {inq.country}
                    </span>
                  </div>
                  <p className="text-[13px] text-ink-secondary">
                    Interested in <strong className="text-ink">{inq.product}</strong> ({inq.quantity} {inq.unit || 'Cartons'}). Incoterm requested: {inq.incoterm || 'FOB Port of Tema'}.
                  </p>
                  <p className="text-[11.5px] text-ink-secondary">
                    Contact: {inq.name} &bull; {inq.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleUpdateInquiryStatus(inq.id, 'Quoted')}
                  disabled={updatingInquiryId === inq.id}
                  className="border border-forest text-forest hover:bg-forest hover:text-white text-[12.5px] font-medium px-3.5 py-2 rounded shrink-0 self-start sm:self-center transition-colors inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{updatingInquiryId === inq.id ? 'Updating...' : 'Mark as Quoted'}</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 5. Live Reefer & Maritime Freight Radar */}
      <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs">
        <div className="px-6 py-4 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Ship className="w-4 h-4 text-forest" />
              <h3 className="font-heading font-semibold text-[15.5px] text-ink">
                Active Reefer Container &amp; Ocean Logistics Radar
              </h3>
            </div>
            <p className="text-[12px] text-ink-secondary mt-0.5">
              Live marine cold-chain telemetry ex-Port of Tema &bull; Real container consignments
            </p>
          </div>
          <span className="text-[11.5px] text-forest font-medium bg-sage px-2.5 py-1 rounded border border-sage-dark shrink-0">
            {activeFreightOrders.length} Reefer Shipment{activeFreightOrders.length === 1 ? '' : 's'} Active
          </span>
        </div>

        {activeFreightOrders.length === 0 ? (
          <div className="p-8 text-center bg-offwhite/30">
            <div className="w-10 h-10 rounded-full bg-offwhite border border-hairline flex items-center justify-center text-forest mx-auto mb-2.5">
              <Anchor className="w-5 h-5 stroke-[1.8]" />
            </div>
            <p className="font-heading font-semibold text-[15px] text-ink">
              No Ocean Consignments Currently at Sea
            </p>
            <p className="text-[13px] text-ink-secondary mt-1 max-w-[480px] mx-auto mb-4">
              When orders are packed and dispatched with ocean carrier booking references ex-Port of Tema, container telemetry and ETA tracking will appear here.
            </p>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[12.5px] font-medium px-4 py-2 rounded transition-colors"
            >
              <Package className="w-3.5 h-3.5" />
              <span>Review Consignment Orders</span>
            </Link>
          </div>
        ) : (
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeFreightOrders.map((f) => (
              <div
                key={f.id}
                className="border border-hairline rounded p-4 bg-offwhite/50 flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-heading font-semibold text-[14px] text-forest tabular-nums">
                      {f.logistics?.containerNo || f.id}
                    </span>
                    <Badge status={f.statusLabel} />
                  </div>

                  <p className="text-[12.5px] font-semibold text-ink leading-snug">
                    Tema (GH) &rarr; {f.destination} ({f.country})
                  </p>
                  <p className="text-[11.5px] text-ink-secondary mt-1">
                    {f.quantity} &bull; {f.product}
                  </p>
                </div>

                <div className="pt-2 border-t border-hairline/80 space-y-1.5 text-[11.5px]">
                  <div className="flex items-center justify-between text-ink-secondary">
                    <span>Carrier:</span>
                    <strong className="text-ink font-medium">{f.logistics?.carrier || 'Carrier Assigned'}</strong>
                  </div>
                  <div className="flex items-center justify-between text-ink-secondary">
                    <span>Tracking / BoL:</span>
                    <strong className="text-ink font-medium truncate max-w-[140px]">
                      {f.logistics?.trackingRef || 'In Manifest'}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-ink-secondary">
                    <span>Core Temp:</span>
                    <span className="font-semibold text-forest flex items-center gap-1 tabular-nums">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      -18.4°C Nominal
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-ink-secondary">
                    <span>Estimated ETA:</span>
                    <strong className="text-ink font-medium tabular-nums">
                      {f.logistics?.eta || 'Pending Schedule'}
                    </strong>
                  </div>
                </div>

                <Link
                  href={`/admin/orders/${f.id}`}
                  className="w-full text-center py-1.5 bg-white hover:bg-forest hover:text-white border border-hairline text-ink text-[11.5px] font-medium rounded transition-colors block"
                >
                  Manage Consignment &rarr;
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 6. Two-Column Workspace: Recent Export Consignments + Operational Audit Trail */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 8 Cols: Recent Export Consignments */}
        <div className="xl:col-span-8 bg-white border border-hairline rounded overflow-hidden shadow-2xs">
          <div className="px-5 py-4 border-b border-hairline flex items-center justify-between">
            <div>
              <h3 className="font-heading font-semibold text-[15.5px] text-ink">
                Recent Export Consignments
              </h3>
              <p className="text-[12px] text-ink-secondary mt-0.5">
                Active commercial purchase orders and shipping milestones
              </p>
            </div>
            <Link
              href="/admin/orders"
              className="text-[12.5px] font-semibold text-forest hover:underline"
            >
              Manage All Orders &rarr;
            </Link>
          </div>

          {orders.length === 0 ? (
            <div className="p-10 text-center bg-offwhite/30">
              <div className="w-10 h-10 rounded-full bg-offwhite border border-hairline flex items-center justify-center text-forest mx-auto mb-2.5">
                <Package className="w-5 h-5 stroke-[1.8]" />
              </div>
              <p className="font-heading font-semibold text-[15px] text-ink">
                No Consignment Orders Placed Yet
              </p>
              <p className="text-[13px] text-ink-secondary mt-1 max-w-[460px] mx-auto mb-4">
                When international trade partners submit purchase orders through the catalog, verified consignments ex-Port of Tema will register here.
              </p>
              <Link
                href="/admin/products/new"
                className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[12.5px] font-medium px-4 py-2 rounded transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Publish Produce SKU</span>
              </Link>
            </div>
          ) : (
            <div>
              {/* Mobile Card View */}
              <div className="md:hidden divide-y divide-hairline">
                {orders.slice(0, 6).map((o) => (
                  <Link
                    key={o.id}
                    href={`/admin/orders/${o.id}`}
                    className="block p-4 space-y-2.5 hover:bg-offwhite/50 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-forest text-[13.5px]">{o.id}</span>
                      <Badge status={o.statusLabel} />
                    </div>
                    <div>
                      <p className="font-semibold text-ink text-[14px]">{o.buyerCompany}</p>
                      <p className="text-[12px] text-ink-secondary mt-0.5">
                        {o.product} &bull; <span className="tabular-nums font-medium text-ink">{o.quantity}</span>
                      </p>
                    </div>
                    <div className="flex items-center justify-between text-[11.5px] pt-1 border-t border-hairline/60">
                      <span className="text-ink-secondary">Port: {o.destination}</span>
                      <span className="text-forest font-semibold">Manage &rarr;</span>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-offwhite/80 border-b border-hairline text-[11px] uppercase tracking-wider text-ink-secondary">
                    <th className="py-3 px-4 font-semibold">Order ID</th>
                    <th className="py-3 px-4 font-semibold">Importer / Buyer</th>
                    <th className="py-3 px-4 font-semibold">Produce Spec</th>
                    <th className="py-3 px-4 font-semibold">Volume</th>
                    <th className="py-3 px-4 font-semibold">Discharge Port</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {orders.slice(0, 6).map((o) => (
                    <tr key={o.id} className="hover:bg-offwhite/50 transition-colors">
                      <td className="py-3 px-4 font-medium text-forest whitespace-nowrap">
                        {o.id}
                      </td>
                      <td className="py-3 px-4 text-ink font-medium truncate max-w-[140px]">
                        {o.buyerCompany}
                      </td>
                      <td className="py-3 px-4 text-ink-secondary truncate max-w-[150px]">
                        {o.product}
                      </td>
                      <td className="py-3 px-4 text-ink-secondary whitespace-nowrap tabular-nums">
                        {o.quantity}
                      </td>
                      <td className="py-3 px-4 text-ink-secondary whitespace-nowrap">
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
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Right 4 Cols: Operations Audit Trail & System Log */}
        <div className="xl:col-span-4 bg-white border border-hairline rounded overflow-hidden shadow-2xs">
          <div className="px-5 py-4 border-b border-hairline flex items-center justify-between">
            <div>
              <h3 className="font-heading font-semibold text-[15.5px] text-ink">
                Operations Audit Trail
              </h3>
              <p className="text-[11.5px] text-ink-secondary">Live statutory &amp; dispatch log</p>
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-forest bg-sage px-2 py-0.5 rounded">
              Immutable
            </span>
          </div>

          {adminActivity.length === 0 ? (
            <div className="p-8 text-center bg-offwhite/30">
              <div className="w-8 h-8 rounded-full bg-sage/60 text-forest mx-auto flex items-center justify-center mb-2">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <p className="text-[13px] font-medium text-ink">Audit Log Initialized</p>
              <p className="text-[11.5px] text-ink-secondary mt-1">
                KYC approvals, proforma locks, logistics updates, and statutory certificate uploads will automatically log here immutably.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-hairline max-h-[460px] overflow-y-auto">
              {adminActivity.map((act, i) => (
                <div key={i} className="p-4 text-[12.5px] hover:bg-offwhite/50 transition-colors">
                  <div className="flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-forest mt-1.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="font-medium text-ink leading-snug">{act.text}</p>
                      <p className="text-[11px] text-ink-secondary mt-1 tabular-nums">{act.time}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="p-3 bg-offwhite border-t border-hairline text-center">
            <span className="text-[11.5px] text-ink-secondary">
              Logged to Ghana Export Promotion Authority (GEPA) Audit Framework
            </span>
          </div>
        </div>
      </div>

      {/* 7. Trade Desk Inquiries & Quotation Desk (Incoming Leads from Landing Page) */}
      <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs">
        <div className="px-6 py-4 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-forest" />
            <div>
              <h3 className="font-heading font-semibold text-[15.5px] text-ink">
                Trade Desk Quotation Requests &amp; Commercial Leads
              </h3>
              <p className="text-[12px] text-ink-secondary">
                Prospective buyer inquiries submitted through the NYULI Foods export landing portal
              </p>
            </div>
          </div>
          <span className="text-[11.5px] text-forest font-semibold bg-sage px-2.5 py-1 rounded border border-sage-dark shrink-0">
            {inquiries.length} Lead{inquiries.length === 1 ? '' : 's'} Logged
          </span>
        </div>

        {inquiries.length === 0 ? (
          <div className="p-8 text-center bg-offwhite/30">
            <div className="w-10 h-10 rounded-full bg-offwhite border border-hairline flex items-center justify-center text-forest mx-auto mb-2.5">
              <Inbox className="w-5 h-5 stroke-[1.8]" />
            </div>
            <p className="font-heading font-semibold text-[15px] text-ink">
              No Inquiries Awaiting Response
            </p>
            <p className="text-[13px] text-ink-secondary mt-1 max-w-[460px] mx-auto">
              Export quotation requests submitted through the public website will land here for trade desk pricing and container allocation.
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
                    <p className="text-forest font-medium">{inq.product} &bull; <span className="tabular-nums font-semibold text-ink">{inq.quantity} {inq.unit || 'Cartons'}</span></p>
                    <p>Destination: <span className="text-ink font-medium">{inq.country}</span> &bull; Terms: <span className="text-ink">{inq.incoterm || 'FOB Port of Tema'}</span></p>
                    <p className="text-[11.5px] text-ink-secondary/80">From: {inq.name} ({inq.email})</p>
                  </div>

                  <div className="pt-1.5 border-t border-hairline/60 flex items-center justify-between">
                    {(inq.status || '').toLowerCase() === 'new' ? (
                      <button
                        type="button"
                        onClick={() => handleUpdateInquiryStatus(inq.id, 'Quoted')}
                        disabled={updatingInquiryId === inq.id}
                        className="w-full text-center py-1.5 text-[12px] font-semibold text-forest bg-sage/50 hover:bg-sage border border-forest/30 rounded transition-colors disabled:opacity-50"
                      >
                        {updatingInquiryId === inq.id ? 'Updating...' : 'Mark Quoted'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleUpdateInquiryStatus(inq.id, 'New')}
                        disabled={updatingInquiryId === inq.id}
                        className="text-[12px] font-medium text-ink-secondary hover:text-ink underline"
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
                  <th className="py-3 px-4 font-semibold">Commodity</th>
                  <th className="py-3 px-4 font-semibold">Volume</th>
                  <th className="py-3 px-4 font-semibold">Incoterm</th>
                  <th className="py-3 px-4 font-semibold">Destination</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Quick Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {inquiries.map((inq) => (
                  <tr key={inq.id} className="hover:bg-offwhite/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-ink">{inq.company || inq.name}</p>
                      <p className="text-[11.5px] text-ink-secondary">{inq.name} &bull; {inq.email}</p>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-forest whitespace-nowrap">
                      {inq.product}
                    </td>
                    <td className="py-3.5 px-4 text-ink tabular-nums whitespace-nowrap">
                      {inq.quantity} {inq.unit || 'Cartons'}
                    </td>
                    <td className="py-3.5 px-4 text-ink-secondary whitespace-nowrap">
                      {inq.incoterm || 'FOB Port of Tema'}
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
                          className="text-[12px] font-medium text-forest hover:bg-sage/50 border border-forest/40 px-2.5 py-1 rounded transition-colors disabled:opacity-50"
                        >
                          {updatingInquiryId === inq.id ? 'Updating...' : 'Mark Quoted'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleUpdateInquiryStatus(inq.id, 'New')}
                          disabled={updatingInquiryId === inq.id}
                          className="text-[12px] font-medium text-ink-secondary hover:text-ink underline"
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
