'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePlatformStore } from '@/lib/store';
import { getBuyerCapabilities, resolveOrderFulfillment } from '@/lib/buyer-capabilities';
import { Badge } from '@/components/ui/Badge';
import { OrderProductSummary } from '@/components/orders/OrderProductSummary';
import { useToast } from '@/components/ui/Toast';
import { ArrowRight, Truck, RefreshCw } from 'lucide-react';

export default function BuyerShipmentsPage() {
  const { orders, buyers, user, syncFromBackend } = usePlatformStore();
  const { showToast } = useToast();
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    syncFromBackend();
  }, [syncFromBackend]);

  const currentBuyer = buyers.find(
    (b) =>
      (user.buyerId && b.id === user.buyerId) ||
      (user.email && b.email.toLowerCase() === user.email.toLowerCase())
  );
  const caps = getBuyerCapabilities(currentBuyer);
  const activeBuyerId = user.buyerId || currentBuyer?.id;
  const myShipments = orders.filter(
    (o) =>
      (activeBuyerId
        ? o.buyerId === activeBuyerId
        : Boolean(user.company && o.buyerCompany === user.company)) &&
      (o.statusLabel || '').trim().toLowerCase() !== 'cancelled' &&
      (o.milestoneIndex >= 3 ||
        o.statusLabel === 'Dispatched' ||
        o.statusLabel === 'In Transit' ||
        o.statusLabel === 'Delivered')
  );

  const handleManualSync = async () => {
    setSyncing(true);
    try {
      await syncFromBackend(true);
      showToast('Deliveries and shipments refreshed.');
    } catch {
      showToast('Failed to refresh shipments.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-heading font-semibold text-[22px] text-ink">
            {caps.navLabels.shipments}
          </h2>
          <p className="text-[14px] text-ink-secondary">
            {caps.isDomestic
              ? 'Track dispatched Ghana cold-chain road deliveries with vehicle references and delivery windows.'
              : caps.isIndividual
              ? 'Track dispatched international air express parcels with courier Air Waybill (AWB) numbers and delivery dates.'
              : 'Track dispatched export consignments with shipping line, container numbers, and estimated port arrivals.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleManualSync}
          disabled={syncing}
          className="text-[12px] font-medium text-ink hover:text-forest border border-hairline bg-white hover:bg-offwhite px-3 py-1.5 rounded transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-forest' : 'text-forest'}`} />
          <span>{syncing ? 'Syncing...' : 'Refresh'}</span>
        </button>
      </div>

      {myShipments.length === 0 ? (
        <div className="bg-white border border-hairline rounded p-12 text-center shadow-2xs">
          <div className="w-12 h-12 rounded-full bg-sage text-forest mx-auto flex items-center justify-center mb-4">
            <Truck className="w-6 h-6" />
          </div>
          <p className="font-heading font-semibold text-[16px] text-ink mb-1">
            No active shipments in transit
          </p>
          <p className="text-[13.5px] text-ink-secondary mb-4 max-w-[440px] mx-auto">
            Once your orders are dispatched for road delivery or freight transit, live tracking references and arrival dates will appear here.
          </p>
          <Link
            href="/portal/orders"
            className="border border-forest text-forest hover:bg-sage/40 text-[13px] font-medium px-4 py-2 rounded transition-colors inline-block"
          >
            View All Orders
          </Link>
        </div>
      ) : (
        <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs">
          {/* Mobile Card View */}
          <div className="md:hidden divide-y divide-hairline">
            {myShipments.map((o) => {
              const p = resolveOrderFulfillment(o, currentBuyer);
              return (
                <div key={o.id} className="p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-forest text-[14px]">{o.id}</span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-sage/60 text-forest">
                        {p.shortBadge}
                      </span>
                    </div>
                    <Badge status={o.statusLabel} />
                  </div>

                  <div>
                    <div className="font-medium text-ink text-[14.5px]">
                      <OrderProductSummary order={o} />
                    </div>
                    <p className="text-[12px] text-ink-secondary mt-0.5">
                      {p.carrierLabel}:{' '}
                      <span className="font-medium text-ink">
                        {o.logistics?.carrier || 'Pending Assignment'}
                      </span>{' '}
                      &bull; {p.unitIdLabel}:{' '}
                      <span className="text-ink tabular-nums">
                        {o.logistics?.containerNo || o.logistics?.trackingRef || '—'}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-[12px] text-ink-secondary pt-1 border-t border-hairline/60">
                    <span>
                      {p.etaLabel}:{' '}
                      <strong className="text-forest tabular-nums">
                        {o.logistics?.eta || 'TBD'}
                      </strong>
                    </span>
                    <span className="tabular-nums">Qty: {o.quantity}</span>
                  </div>

                  <Link
                    href={`/portal/orders/${o.id}`}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-[12.5px] font-medium text-forest bg-sage/50 hover:bg-sage rounded border border-forest/20 transition-colors"
                  >
                    <span>Track Progress</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13.5px]">
              <thead>
                <tr className="bg-offwhite border-b border-hairline text-[11.5px] uppercase tracking-wider text-ink-secondary">
                  <th className="py-3.5 px-5 font-medium">Order ID</th>
                  <th className="py-3.5 px-4 font-medium">Product</th>
                  <th className="py-3.5 px-4 font-medium">Quantity</th>
                  <th className="py-3.5 px-4 font-medium">
                    {caps.isDomestic ? 'Cold Fleet / Courier' : caps.isIndividual ? 'Air Courier' : 'Shipping Line'}
                  </th>
                  <th className="py-3.5 px-4 font-medium">
                    {caps.isDomestic ? 'Waybill / Plate' : caps.isIndividual ? 'Air Waybill (AWB)' : 'Container / Ref'}
                  </th>
                  <th className="py-3.5 px-4 font-medium">
                    {caps.isDomestic || caps.isIndividual ? 'Est. Delivery' : 'Est. Port Arrival'}
                  </th>
                  <th className="py-3.5 px-4 font-medium">Status</th>
                  <th className="py-3.5 px-5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {myShipments.map((o) => {
                  const p = resolveOrderFulfillment(o, currentBuyer);
                  return (
                    <tr key={o.id} className="hover:bg-offwhite/50 transition-colors">
                      <td className="py-3.5 px-5 font-medium text-forest whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span>{o.id}</span>
                          <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-offwhite border border-hairline text-ink-secondary">
                            {p.shortBadge}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-ink max-w-[240px]">
                        <OrderProductSummary order={o} />
                      </td>
                      <td className="py-3.5 px-4 text-ink-secondary whitespace-nowrap tabular-nums">
                        {o.quantity}
                      </td>
                      <td className="py-3.5 px-4 text-ink font-medium whitespace-nowrap">
                        {o.logistics?.carrier || 'Pending Assignment'}
                      </td>
                      <td className="py-3.5 px-4 text-ink-secondary tabular-nums whitespace-nowrap">
                        {o.logistics?.containerNo || o.logistics?.trackingRef || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-forest font-semibold tabular-nums whitespace-nowrap">
                        {o.logistics?.eta || 'TBD'}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge status={o.statusLabel} />
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <Link
                          href={`/portal/orders/${o.id}`}
                          className="inline-flex items-center gap-1 text-[13px] font-medium text-forest hover:underline"
                        >
                          <span>Track</span>
                          <ArrowRight className="w-3.5 h-3.5" />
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
  );
}
