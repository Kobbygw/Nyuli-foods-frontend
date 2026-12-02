'use client';

import React, { Suspense, useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import {
  Package,
  Plus,
  Ship,
  Clock,
  Layers,
  CheckCircle,
  Search,
  Filter,
  Download,
  RotateCcw,
  Anchor,
  ArrowRight,
  Boxes,
  FileSpreadsheet,
  AlertCircle,
  Building2,
  Calendar,
  ExternalLink,
  MapPin,
  RefreshCw,
  Loader2,
  Truck,
  Globe,
} from 'lucide-react';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { GHANA_REGIONS, GHANA_MAJOR_CITIES, DOMESTIC_DELIVERY_METHODS } from '@/lib/constants';
import { MarketType } from '@/types';

function AdminOrdersContent({ initialQuery }: { initialQuery: string }) {
  const router = useRouter();
  const { orders, buyers, products, deliveryMethods, syncFromBackend } = usePlatformStore();
  const { showToast } = useToast();

  const [syncing, setSyncing] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    Promise.resolve()
      .then(() => {
        setSyncing(true);
        return syncFromBackend();
      })
      .finally(() => setSyncing(false));
  }, [syncFromBackend]);

  const handleManualSync = async () => {
    setSyncing(true);
    try {
      await syncFromBackend();
      showToast('Consignments directory refreshed from live database.');
    } catch {
      showToast('Failed to refresh consignments.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const [activeTab, setActiveTab] = useState('ALL');
  const [marketFilter, setMarketFilter] = useState<'ALL' | 'domestic' | 'international'>('ALL');
  const [search, setSearch] = useState(initialQuery);
  const [payFilter, setPayFilter] = useState('ALL');
  const [portFilter, setPortFilter] = useState('ALL');

  // Create Order Modal State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const activeBuyers = buyers.filter((b) => b.status === 'Active');
  const [createBuyerId, setCreateBuyerId] = useState(activeBuyers[0]?.id || 'buy-1');
  const [createMarketType, setCreateMarketType] = useState<MarketType>('domestic');
  const [createRegion, setCreateRegion] = useState('Greater Accra');
  const [createCity, setCreateCity] = useState('Accra');
  const [createDeliveryMethod, setCreateDeliveryMethod] = useState<string>(DOMESTIC_DELIVERY_METHODS[0]);
  const [createProduct, setCreateProduct] = useState('Frozen Yam Chips');
  const [createQty, setCreateQty] = useState('');
  const [createIncoterm, setCreateIncoterm] = useState('CIF Port of Rotterdam');

  const tabs = [
    { label: 'All Orders', key: 'ALL' },
    { label: 'Pending Confirmation', key: 'Pending Confirmation' },
    { label: 'Packhouse Processing', key: 'Processing' },
    { label: 'In Transit', key: 'In Transit' },
    { label: 'Delivered', key: 'Delivered' },
  ];

  // Distinct destination ports for the corridor filter
  const destinationPorts = useMemo(() => {
    return Array.from(new Set(orders.map((o) => o.destination))).filter(Boolean);
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const matchTab = activeTab === 'ALL' || o.statusLabel === activeTab;
      const matchMarket = marketFilter === 'ALL' || (o.marketType || 'international') === marketFilter;
      const matchPay = payFilter === 'ALL' || o.paymentStatus === payFilter;
      const matchPort = portFilter === 'ALL' || o.destination === portFilter;
      const matchSearch =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.buyerCompany.toLowerCase().includes(q) ||
        o.product.toLowerCase().includes(q) ||
        o.destination.toLowerCase().includes(q);

      return matchTab && matchMarket && matchPay && matchPort && matchSearch;
    });
  }, [orders, activeTab, marketFilter, payFilter, portFilter, search]);

  // Aggregate metrics for manifest footer
  const totalCartonsFiltered = useMemo(() => {
    return filteredOrders.reduce((sum, o) => {
      const match = o.quantity.match(/(\d+[\d,]*)/);
      if (match) {
        return sum + parseInt(match[1].replace(/,/g, ''), 10);
      }
      return sum;
    }, 0);
  }, [filteredOrders]);

  const totalValueFiltered = useMemo(() => {
    return filteredOrders.reduce((sum, o) => {
      const val = parseFloat((o.orderTotal || '0').replace(/[^0-9.]/g, '')) || 0;
      return sum + val;
    }, 0);
  }, [filteredOrders]);

  const handleExportManifestCSV = () => {
    const headers = [
      'Consignment Ref',
      'Buyer Company',
      'Country',
      'Produce Specification',
      'Volume',
      'Destination Port',
      'Incoterm',
      'Milestone Status',
      'Payment Status',
      'Ocean Carrier',
      'Container No',
      'Commercial Value',
    ];

    const rows = filteredOrders.map((o) => [
      `"${o.id}"`,
      `"${o.buyerCompany.replace(/"/g, '""')}"`,
      `"${o.country.replace(/"/g, '""')}"`,
      `"${o.product.replace(/"/g, '""')}"`,
      `"${o.quantity.replace(/"/g, '""')}"`,
      `"${o.destination.replace(/"/g, '""')}"`,
      `"${(o.incoterm || 'CIF').replace(/"/g, '""')}"`,
      `"${o.statusLabel}"`,
      `"${o.paymentStatus}"`,
      `"${o.logistics?.carrier || 'Pending Booking'}"`,
      `"${o.logistics?.containerNo || 'Pending Allocation'}"`,
      `"${(o.orderTotal || 'Quote on Proforma').replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute(
      'download',
      `NYULI_Export_Manifest_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast('Export manifest CSV generated & downloaded.');
  };

  const handleResetFilters = () => {
    setActiveTab('ALL');
    setMarketFilter('ALL');
    setSearch('');
    setPayFilter('ALL');
    setPortFilter('ALL');
    showToast('Filters reset to default view.');
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createQty.trim()) return;

    const buyer = buyers.find((b) => b.id === createBuyerId) || activeBuyers[0] || buyers[0];
    if (!buyer) {
      showToast('Please select a valid buyer account.', 'error');
      return;
    }

    setCreating(true);
    try {
      const isDom = createMarketType === 'domestic';
      const destinationStr = isDom
        ? `${createCity.trim()}, ${createRegion} Region`
        : buyer.port || 'Port of Rotterdam, Netherlands';

      const newOrder = await api.orders.create({
        buyerId: buyer.id,
        product: createProduct,
        quantity: createQty.trim(),
        destination: destinationStr,
        country: isDom ? 'Ghana' : buyer.country || 'Netherlands',
        incoterm: isDom ? createDeliveryMethod : createIncoterm,
        marketType: createMarketType,
        currency: isDom ? 'GHS' : 'USD',
        region: isDom ? createRegion : undefined,
        city: isDom ? createCity.trim() : undefined,
        deliveryMethod: isDom ? createDeliveryMethod : undefined,
      });

      // Synchronize into Zustand store
      usePlatformStore.setState((state) => ({
        orders: [newOrder, ...state.orders.filter((o) => o.id !== newOrder.id)],
      }));

      setIsCreateOpen(false);
      setCreateQty('');
      showToast(
        isDom
          ? `Domestic Order ${newOrder.id} created successfully.`
          : `Consignment ${newOrder.id} created successfully.`
      );
      router.push(`/admin/orders/${newOrder.id}`);
    } catch (err: any) {
      console.error('Failed to create consignment:', err);
      showToast(err?.message || 'Failed to create consignment order.', 'error');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Executive Operations Header */}
      <div className="bg-white border border-hairline rounded p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <h1 className="font-heading font-semibold text-[22px] sm:text-[25px] text-ink leading-tight">
              Orders &amp; Fulfillment Registry
            </h1>
            <p className="text-[13.5px] text-ink-secondary">
              Manage Ghana domestic deliveries and international export orders, milestones, carrier assignments, and payments.
            </p>
          </div>

          {/* Action Triggers */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleManualSync}
              disabled={syncing}
              className="bg-white border border-hairline hover:border-forest text-ink text-[12.5px] font-medium px-3.5 py-2 rounded transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-forest' : 'text-forest'}`} />
              <span>{syncing ? 'Syncing...' : 'Sync Consignments'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportManifestCSV}
              className="bg-white border border-hairline hover:border-forest text-ink text-[12.5px] font-medium px-3.5 py-2 rounded transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-forest" />
              <span>Export Manifest CSV</span>
            </button>
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="bg-forest hover:bg-forest-dark text-white text-[12.5px] font-medium px-4 py-2 rounded transition-colors inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Create Consignment</span>
            </button>
          </div>
        </div>

        {/* 2. Interactive Pipeline Summary Cards */}
        <div className="mt-5 pt-4 border-t border-hairline grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('ALL')}
            className={cn(
              'p-3 rounded border text-left transition-all cursor-pointer',
              activeTab === 'ALL'
                ? 'bg-sage/40 border-forest shadow-2xs'
                : 'bg-offwhite/50 border-hairline hover:border-hairline/80 hover:bg-offwhite'
            )}
          >
            <div className="flex items-center justify-between text-ink-secondary mb-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider">All Bookings</span>
              <Boxes className="w-3.5 h-3.5 text-forest" />
            </div>
            <p className="font-heading font-semibold text-[20px] text-ink tabular-nums">
              {orders.length}
            </p>
            <p className="text-[11px] text-ink-secondary truncate">Active &amp; completed</p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('Pending Confirmation')}
            className={cn(
              'p-3 rounded border text-left transition-all cursor-pointer',
              activeTab === 'Pending Confirmation'
                ? 'bg-gold-soft/30 border-[#7A5908] shadow-2xs'
                : 'bg-offwhite/50 border-hairline hover:border-hairline/80 hover:bg-offwhite'
            )}
          >
            <div className="flex items-center justify-between text-[#7A5908] mb-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider">Pending Proforma</span>
              <Clock className="w-3.5 h-3.5" />
            </div>
            <p className="font-heading font-semibold text-[20px] text-ink tabular-nums">
              {orders.filter((o) => o.statusLabel === 'Pending Confirmation').length}
            </p>
            <p className="text-[11px] text-[#7A5908] truncate">Awaiting rate lock</p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('Processing')}
            className={cn(
              'p-3 rounded border text-left transition-all cursor-pointer',
              activeTab === 'Processing'
                ? 'bg-sage/40 border-forest shadow-2xs'
                : 'bg-offwhite/50 border-hairline hover:border-hairline/80 hover:bg-offwhite'
            )}
          >
            <div className="flex items-center justify-between text-ink-secondary mb-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider">Packhouse Line</span>
              <Layers className="w-3.5 h-3.5 text-forest" />
            </div>
            <p className="font-heading font-semibold text-[20px] text-ink tabular-nums">
              {orders.filter((o) => o.statusLabel === 'Processing').length}
            </p>
            <p className="text-[11px] text-ink-secondary truncate">IQF freezing &amp; pack</p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('In Transit')}
            className={cn(
              'p-3 rounded border text-left transition-all cursor-pointer',
              activeTab === 'In Transit'
                ? 'bg-sage/40 border-forest shadow-2xs'
                : 'bg-offwhite/50 border-hairline hover:border-hairline/80 hover:bg-offwhite'
            )}
          >
            <div className="flex items-center justify-between text-forest mb-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider">In Transit</span>
              <Truck className="w-3.5 h-3.5" />
            </div>
            <p className="font-heading font-semibold text-[20px] text-forest tabular-nums">
              {orders.filter((o) => o.statusLabel === 'In Transit' || o.statusLabel === 'Dispatched').length}
            </p>
            <p className="text-[11px] text-forest truncate">Road &amp; freight in transit</p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('Delivered')}
            className={cn(
              'p-3 rounded border text-left transition-all cursor-pointer',
              activeTab === 'Delivered'
                ? 'bg-sage/40 border-forest shadow-2xs'
                : 'bg-offwhite/50 border-hairline hover:border-hairline/80 hover:bg-offwhite'
            )}
          >
            <div className="flex items-center justify-between text-ink-secondary mb-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider">Delivered</span>
              <CheckCircle className="w-3.5 h-3.5 text-forest" />
            </div>
            <p className="font-heading font-semibold text-[20px] text-ink tabular-nums">
              {orders.filter((o) => o.statusLabel === 'Delivered').length}
            </p>
            <p className="text-[11px] text-ink-secondary truncate">Completed deliveries</p>
          </button>
        </div>
      </div>

      {/* 3. Multi-Parameter Filter & Stage Controls */}
      <div className="bg-white border border-hairline rounded p-4 sm:p-5 shadow-2xs space-y-4">
        {/* Milestone Stage Tabs with Counts */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-hairline">
          {tabs.map((t) => {
            const count =
              t.key === 'ALL'
                ? orders.length
                : orders.filter((o) => o.statusLabel === t.key).length;
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                className={cn(
                  'px-3.5 py-1.5 text-[12.5px] font-medium whitespace-nowrap rounded transition-colors cursor-pointer flex items-center gap-1.5',
                  active
                    ? 'bg-forest text-white'
                    : 'text-ink-secondary hover:text-ink hover:bg-offwhite'
                )}
              >
                <span>{t.label}</span>
                <span
                  className={cn(
                    'text-[11px] px-1.5 py-0.2 rounded-full tabular-nums',
                    active ? 'bg-white/20 text-white' : 'bg-offwhite text-ink-secondary'
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Secondary Filter Inputs: Search, Payment Status, Destination Port, Reset */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] sm:min-w-[280px]">
            <Search className="w-4 h-4 text-ink-secondary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by Order Ref, Importer, Produce, or Port..."
              className="input-field pl-9 text-[13px] w-full"
            />
          </div>

          <div className="w-full sm:w-auto flex flex-wrap items-center gap-2.5">
            <select
              value={marketFilter}
              onChange={(e) => setMarketFilter(e.target.value as any)}
              className="input-field text-[12.5px] sm:w-[160px]"
            >
              <option value="ALL">All Market Channels</option>
              <option value="domestic">Ghana Domestic</option>
              <option value="international">Export Ocean Freight</option>
            </select>

            <select
              value={payFilter}
              onChange={(e) => setPayFilter(e.target.value)}
              className="input-field text-[12.5px] sm:w-[160px]"
            >
              <option value="ALL">All Payment Status</option>
              <option value="Unpaid">Unpaid</option>
              <option value="Deposit Paid">Deposit Paid</option>
              <option value="Paid in Full">Paid in Full</option>
            </select>

            <select
              value={portFilter}
              onChange={(e) => setPortFilter(e.target.value)}
              className="input-field text-[12.5px] sm:w-[170px]"
            >
              <option value="ALL">All Destinations</option>
              {destinationPorts.map((port) => (
                <option key={port} value={port}>
                  {port}
                </option>
              ))}
            </select>

            {(search || payFilter !== 'ALL' || portFilter !== 'ALL' || activeTab !== 'ALL' || marketFilter !== 'ALL') && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-ink-secondary hover:text-forest border border-hairline px-3 py-2 rounded transition-colors bg-white hover:bg-offwhite cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 4. High-Density Consignments Matrix Table */}
      <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs">
        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-hairline">
          {filteredOrders.length === 0 ? (
            <div className="p-8 text-center text-ink-secondary text-[13px]">
              No export consignments match the selected filters.
            </div>
          ) : (
            filteredOrders.map((o) => (
              <Link
                key={o.id}
                href={`/admin/orders/${o.id}`}
                className="block p-4 space-y-2.5 hover:bg-offwhite/50 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="font-heading font-semibold text-forest text-[14px]">{o.id}</span>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-forest bg-sage/70 px-1.5 py-0.5 rounded">
                      {o.marketType === 'domestic' ? 'Ghana' : 'Export'}
                    </span>
                  </div>
                  <Badge status={o.statusLabel} />
                </div>

                <div>
                  <p className="font-semibold text-ink text-[14.5px]">{o.buyerCompany}</p>
                  <p className="text-[12.5px] text-ink-secondary mt-0.5">
                    {o.product} &bull; <strong className="text-ink font-medium tabular-nums">{o.quantity}</strong>
                  </p>
                </div>

                <div className="flex items-center justify-between text-[12px] pt-1 border-t border-hairline/60">
                  <span className="text-ink-secondary">
                    Port: <span className="text-ink font-medium">{o.destination}</span>
                  </span>
                  <span className="font-semibold text-ink tabular-nums">{o.orderTotal}</span>
                </div>

                <div className="flex items-center justify-between text-[11.5px] text-ink-secondary pt-0.5">
                  <span className="tabular-nums">Date: {o.orderDate}</span>
                  <span className="text-forest font-semibold flex items-center gap-1">
                    Manage Order &rarr;
                  </span>
                </div>
              </Link>
            ))
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="bg-offwhite/80 border-b border-hairline text-[11px] uppercase tracking-wider text-ink-secondary">
                <th className="py-3.5 px-5 font-semibold">Consignment Ref</th>
                <th className="py-3.5 px-4 font-semibold">Importer / Buyer</th>
                <th className="py-3.5 px-4 font-semibold">Produce &amp; Grade</th>
                <th className="py-3.5 px-4 font-semibold">Export Volume</th>
                <th className="py-3.5 px-4 font-semibold">Discharge &amp; Carrier</th>
                <th className="py-3.5 px-4 font-semibold">Commercial Value</th>
                <th className="py-3.5 px-4 font-semibold">Milestone</th>
                <th className="py-3.5 px-5 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-ink-secondary">
                    <p className="font-heading font-medium text-[15px] text-ink mb-1">
                      No export consignments match the selected filters.
                    </p>
                    <p className="text-[13px] text-ink-secondary">
                      Try adjusting your keyword search, payment filter, or selected destination corridor.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((o) => (
                  <tr
                    key={o.id}
                    onClick={() => router.push(`/admin/orders/${o.id}`)}
                    className="hover:bg-offwhite/50 cursor-pointer transition-colors"
                  >
                    {/* Consignment Ref + Order Date + Incoterm */}
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="font-heading font-semibold text-forest text-[13.5px]">
                          {o.id}
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-forest bg-sage/70 px-1.5 py-0.5 rounded">
                          {o.marketType === 'domestic' ? 'Ghana' : 'Export'}
                        </span>
                      </div>
                      <div className="text-[11px] text-ink-secondary tabular-nums">
                        {o.orderDate} &bull;{' '}
                        <span className="font-medium text-ink">{o.incoterm || 'Standard'}</span>
                      </div>
                    </td>

                    {/* Importer / Company */}
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-ink truncate max-w-[170px]">
                        {o.buyerCompany}
                      </div>
                      <div className="text-[11.5px] text-ink-secondary truncate max-w-[170px]">
                        {o.country} &bull; {o.contactName}
                      </div>
                    </td>

                    {/* Produce Specification */}
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-ink truncate max-w-[170px]">
                        {o.product}
                      </div>
                      <div className="text-[11px] text-ink-secondary">
                        {o.marketType === 'domestic' ? 'Local Wholesale Pack' : 'Standard Export Grade'}
                      </div>
                    </td>

                    {/* Volume & Weight */}
                    <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                      <span className="font-semibold text-ink">{o.quantity}</span>
                    </td>

                    {/* Discharge Port & Logistics */}
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-ink truncate max-w-[160px] flex items-center gap-1">
                        {o.marketType === 'domestic' ? (
                          <Truck className="w-3 h-3 text-forest shrink-0" />
                        ) : (
                          <Anchor className="w-3 h-3 text-forest shrink-0" />
                        )}
                        <span>{o.destination}</span>
                      </div>
                      <div className="text-[11px] text-ink-secondary truncate max-w-[160px]">
                        {o.logistics?.carrier ? (
                          <span>
                            {o.logistics.carrier} &bull;{' '}
                            {o.logistics.containerNo || 'Assigned'}
                          </span>
                        ) : (
                          <span className="text-slate-400">
                            {o.marketType === 'domestic' ? 'Road Fleet Pending' : 'Logistics Pending Booking'}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Commercial Value & Payment Status */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-semibold text-ink tabular-nums">
                        {o.orderTotal || 'Quote on Proforma'}
                      </div>
                      <div className="mt-0.5">
                        <Badge status={o.paymentStatus} />
                      </div>
                    </td>

                    {/* Milestone Status Badge (Clean, solid badge) */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <Badge status={o.statusLabel} />
                    </td>

                    {/* Action Button */}
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <Link
                        href={`/admin/orders/${o.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-forest hover:text-forest-dark border border-hairline hover:border-forest px-2.5 py-1 rounded bg-white hover:bg-offwhite transition-colors cursor-pointer"
                      >
                        <span>Manage</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* 5. Real-Time Cargo Manifest Summary Footer */}
        <div className="px-5 py-3.5 bg-offwhite/80 border-t border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[12px] text-ink-secondary">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              Showing <strong className="text-ink">{filteredOrders.length}</strong> of{' '}
              <strong className="text-ink">{orders.length}</strong> Consignments
            </span>
            <span className="text-hairline hidden sm:inline">&bull;</span>
            <span>
              Consolidated Volume:{' '}
              <strong className="text-ink tabular-nums">
                {totalCartonsFiltered.toLocaleString()} Master Cartons
              </strong>{' '}
              (~{(totalCartonsFiltered * 0.01).toFixed(1)} MT)
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span>Channel Split:</span>
            <strong className="text-forest font-semibold text-[12.5px] tabular-nums">
              {filteredOrders.filter((o) => o.marketType === 'domestic').length} Domestic &bull;{' '}
              {filteredOrders.filter((o) => o.marketType !== 'domestic').length} Export
            </strong>
          </div>
        </div>
      </div>

      {/* 6. Upgraded "Create Consignment" Modal */}
      {isCreateOpen && (
        <Modal
          isOpen={isCreateOpen}
          onClose={() => setIsCreateOpen(false)}
          title="Create Order / Consignment"
        >
          <form onSubmit={handleCreateOrder} className="space-y-4">
            {/* Channel Switcher */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-surface-muted rounded-lg border border-border">
              <button
                type="button"
                onClick={() => setCreateMarketType('domestic')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded text-[12.5px] font-medium transition-all ${
                  createMarketType === 'domestic'
                    ? 'bg-white text-forest shadow-sm border border-forest/20'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                <Truck className="w-3.5 h-3.5 text-forest" />
                <span>Ghana Domestic</span>
              </button>
              <button
                type="button"
                onClick={() => setCreateMarketType('international')}
                className={`flex items-center justify-center gap-2 py-2 px-3 rounded text-[12.5px] font-medium transition-all ${
                  createMarketType === 'international'
                    ? 'bg-white text-forest shadow-sm border border-forest/20'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                <Globe className="w-3.5 h-3.5 text-forest" />
                <span>International Export</span>
              </button>
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-ink mb-1">
                Buyer / Customer Account *
              </label>
              <select
                value={createBuyerId}
                onChange={(e) => setCreateBuyerId(e.target.value)}
                className="input-field w-full text-[13px]"
              >
                {activeBuyers.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.company} ({b.buyerType === 'domestic' || b.country === 'Ghana' ? 'Ghana Domestic' : b.country} &bull; {b.contact})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Produce Commodity *
                </label>
                <select
                  value={createProduct}
                  onChange={(e) => setCreateProduct(e.target.value)}
                  className="input-field w-full text-[13px]"
                >
                  {products
                    .filter((p) => p.publishedBuyer)
                    .map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name} ({p.category})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-[12.5px] font-medium text-ink mb-1">
                  Order Volume / Cartons *
                </label>
                <input
                  type="text"
                  required
                  placeholder={createMarketType === 'domestic' ? 'e.g. 50 Cartons' : 'e.g. 500 Cartons (5 MT)'}
                  value={createQty}
                  onChange={(e) => setCreateQty(e.target.value)}
                  className="input-field w-full text-[13px]"
                />
              </div>
            </div>

            {createMarketType === 'domestic' ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    Ghana Region *
                  </label>
                  <select
                    value={createRegion}
                    onChange={(e) => setCreateRegion(e.target.value)}
                    className="input-field w-full text-[13px]"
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
                    value={createCity}
                    onChange={(e) => setCreateCity(e.target.value)}
                    className="input-field w-full text-[13px]"
                    placeholder="e.g. Accra"
                  />
                </div>

                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    Fulfillment Method *
                  </label>
                  <select
                    value={createDeliveryMethod}
                    onChange={(e) => setCreateDeliveryMethod(e.target.value)}
                    className="input-field w-full text-[13px]"
                  >
                    {deliveryMethods.filter((m) => m.marketType === 'domestic' && m.isActive).length > 0
                      ? deliveryMethods
                          .filter((m) => m.marketType === 'domestic' && m.isActive)
                          .map((m) => (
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
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    Incoterm &amp; Shipping Route *
                  </label>
                  <select
                    value={createIncoterm}
                    onChange={(e) => setCreateIncoterm(e.target.value)}
                    className="input-field w-full text-[13px]"
                  >
                    {deliveryMethods.filter((m) => m.marketType === 'international' && m.isActive).length > 0
                      ? deliveryMethods
                          .filter((m) => m.marketType === 'international' && m.isActive)
                          .map((m) => (
                            <option key={m.id} value={m.name}>
                              {m.name}
                            </option>
                          ))
                      : (
                        <>
                          <option value="CIF Port of Rotterdam">CIF Port of Rotterdam (Netherlands)</option>
                          <option value="CIF London Gateway">CIF London Gateway (United Kingdom)</option>
                          <option value="CIF Port of Hamburg">CIF Port of Hamburg (Germany)</option>
                          <option value="CIF Port of Antwerp">CIF Port of Antwerp (Belgium)</option>
                          <option value="FOB Port of Tema">FOB Port of Tema (Ghana)</option>
                          <option value="CFR Destination Port">CFR Destination Port</option>
                        </>
                      )}
                  </select>
                </div>

                <div>
                  <label className="block text-[12.5px] font-medium text-ink mb-1">
                    Initial Milestone State
                  </label>
                  <input
                    type="text"
                    disabled
                    value="Pending Commercial Confirmation"
                    className="input-field w-full text-[13px] bg-offwhite text-ink-secondary"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2.5 pt-3 border-t border-hairline">
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="border border-hairline hover:bg-offwhite px-4 py-2 rounded text-[13px] font-medium transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="bg-forest hover:bg-forest-dark text-white px-5 py-2 rounded text-[13px] font-medium transition-colors shadow-xs cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                {creating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Creating Consignment...</span>
                  </>
                ) : (
                  <span>Create Consignment Order</span>
                )}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function AdminOrdersWithParams() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  return <AdminOrdersContent key={initialQuery} initialQuery={initialQuery} />;
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={null}>
      <AdminOrdersWithParams />
    </Suspense>
  );
}
