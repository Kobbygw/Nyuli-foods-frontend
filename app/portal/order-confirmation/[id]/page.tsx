'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { usePlatformStore } from '@/lib/store';
import { api } from '@/lib/api';
import { Order } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { usePageTitle } from '@/lib/usePageTitle';
import { Check, ArrowRight, LayoutDashboard, Loader2, PackageCheck, AlertCircle } from 'lucide-react';

export default function OrderConfirmationPage() {
  const params = useParams();
  const id = params?.id as string;
  usePageTitle(id ? `Order ${id} Confirmed` : 'Order Confirmed');
  const { orders, syncFromBackend } = usePlatformStore();
  const [loading, setLoading] = useState(false);
  const [fetchedOrder, setFetchedOrder] = useState<Order | null>(null);

  const attemptedFetchIdRef = React.useRef<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const existing = orders.find((o) => o.id === id);
    if (existing) {
      setFetchedOrder(existing);
      return;
    }
    if (attemptedFetchIdRef.current === id) return;
    attemptedFetchIdRef.current = id;
    setLoading(true);
    api.orders
      .get(id)
      .then((o) => {
        if (o && o.id) setFetchedOrder(o);
      })
      .catch(() => {
        // Order not found or inaccessible; avoid infinite re-sync loop
      })
      .finally(() => setLoading(false));
  }, [id, orders]);

  const order = fetchedOrder || orders.find((o) => o.id === id);

  if (loading) {
    return (
      <div className="max-w-[620px] mx-auto bg-white border border-hairline rounded p-12 text-center my-6">
        <Loader2 className="w-8 h-8 text-forest animate-spin mx-auto mb-4" />
        <h3 className="font-heading font-semibold text-[17px] text-ink">
          Retrieving Consignment Record...
        </h3>
        <p className="text-[13.5px] text-ink-secondary mt-1">
          Connecting to NYULI Foods maritime ledger.
        </p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-[620px] mx-auto bg-white border border-hairline rounded p-8 text-center my-6">
        <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-700 mx-auto flex items-center justify-center mb-4">
          <AlertCircle className="w-6 h-6 stroke-[2]" />
        </div>
        <h3 className="font-heading font-semibold text-[18px] text-ink mb-1.5">
          Consignment {id} Not Found
        </h3>
        <p className="text-[14px] text-ink-secondary mb-6 leading-relaxed">
          The requested consignment reference could not be located on your verified importer ledger.
        </p>
        <div className="flex justify-center gap-3">
          <Link
            href="/portal/orders"
            className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-5 py-2.5 rounded transition-colors"
          >
            <span>View All Orders</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/portal/dashboard"
            className="inline-flex items-center gap-1.5 border border-hairline text-ink hover:border-forest text-[13.5px] font-medium px-4 py-2.5 rounded transition-colors"
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Dashboard</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[640px] mx-auto bg-white border border-hairline rounded p-8 sm:p-10 text-center my-6 shadow-2xs">
      <div className="w-14 h-14 rounded-full bg-sage text-forest mx-auto flex items-center justify-center mb-4">
        <Check className="w-7 h-7 stroke-[2.5]" />
      </div>

      <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-forest bg-sage px-2.5 py-0.5 rounded mb-3">
        <PackageCheck className="w-3.5 h-3.5" />
        <span>
          {order.marketType === 'domestic' ? 'Ghana Domestic Order Registered' : 'Export Consignment Registered'}
        </span>
      </div>

      <h2 className="font-heading font-semibold text-[24px] sm:text-[26px] text-ink mb-2 leading-tight">
        {order.marketType === 'domestic'
          ? 'Domestic Order Successfully Received'
          : 'Purchase Order Successfully Transmitted'}
      </h2>
      <p className="text-[14px] text-ink-secondary mb-7 leading-relaxed max-w-[500px] mx-auto">
        {order.marketType === 'domestic'
          ? 'Our logistics and packhouse operations team in Kumasi has logged your order. Your cold-chain road delivery schedule is being prepared.'
          : 'Our export operations desk in Kumasi has logged your consignment order. A commercial proforma invoice will be issued within 24 business hours.'}
      </p>

      <div className="bg-offwhite border border-hairline rounded p-5 text-left text-[13px] space-y-2.5 mb-7">
        <div className="flex justify-between items-center">
          <span className="text-ink-secondary">Order Reference:</span>
          <strong className="text-forest font-semibold text-[14px] tabular-nums">{order.id}</strong>
        </div>
        <div className="flex justify-between">
          <span className="text-ink-secondary">Produce Specification:</span>
          <span className="text-ink font-medium text-right max-w-[320px]">{order.product}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-ink-secondary">Total Volume:</span>
          <span className="text-ink font-semibold tabular-nums">{order.quantity}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-ink-secondary">
            {order.marketType === 'domestic' ? 'Delivery Destination:' : 'Destination Port of Entry:'}
          </span>
          <span className="text-ink font-medium">{order.destination}</span>
        </div>
        {order.incoterm && (
          <div className="flex justify-between">
            <span className="text-ink-secondary">
              {order.marketType === 'domestic' ? 'Logistics Route:' : 'Commercial Incoterm:'}
            </span>
            <span className="text-ink font-medium">{order.incoterm}</span>
          </div>
        )}
        <div className="flex justify-between items-center border-t border-hairline pt-2.5">
          <span className="text-ink-secondary">Fulfillment Status:</span>
          <Badge status={order.statusLabel} />
        </div>
      </div>

      <div className="flex flex-col sm:flex-row justify-center gap-3">
        <Link
          href={`/portal/orders/${order.id}`}
          className="inline-flex items-center justify-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-6 py-2.5 rounded transition-colors shadow-xs"
        >
          <span>
            {order.marketType === 'domestic' ? 'Track Road Cold Chain' : 'Track Consignment Cold Chain'}
          </span>
          <ArrowRight className="w-4 h-4" />
        </Link>
        <Link
          href="/portal/dashboard"
          className="inline-flex items-center justify-center gap-1.5 border border-hairline text-ink hover:border-forest text-[13.5px] font-medium px-5 py-2.5 rounded transition-colors hover:bg-offwhite"
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Return to Dashboard</span>
        </Link>
      </div>
    </div>
  );
}
