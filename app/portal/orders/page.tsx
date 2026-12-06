'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePlatformStore } from '@/lib/store';
import { Badge } from '@/components/ui/Badge';
import { OrderProductSummary } from '@/components/orders/OrderProductSummary';
import {
  getBuyerCapabilities,
  resolveOrderFulfillment,
} from '@/lib/buyer-capabilities';
import { Plus, ArrowRight } from 'lucide-react';

export default function BuyerOrdersPage() {
  const { orders, buyers, user, syncFromBackend } = usePlatformStore();

  useEffect(() => {
    syncFromBackend();
  }, [syncFromBackend]);

  const currentBuyer =
    buyers.find((b) => b.id === user.buyerId) ||
    buyers.find((b) => b.email.toLowerCase() === (user.email || '').toLowerCase());
  const activeBuyerId = user.buyerId || currentBuyer?.id;
  const caps = getBuyerCapabilities(currentBuyer);

  const myOrders = orders.filter(
    (o) => o.buyerId === activeBuyerId || (user.company && o.buyerCompany === user.company)
  );

  const trackLabelForMode = (mode: 'domestic_road' | 'air_parcel' | 'ocean_export') => {
    if (mode === 'domestic_road') return 'Track Delivery';
    if (mode === 'air_parcel') return 'Track Parcel';
    return 'Track Consignment';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-heading font-semibold text-[22px] text-ink">
            {caps.navLabels.orders}
          </h2>
          <p className="text-[14px] text-ink-secondary">
            {caps.isDomestic
              ? 'Review your active and past Ghana orders, payment status, and cold-chain road delivery progress.'
              : caps.isIndividual
                ? 'Review your personal air-parcel orders, payment confirmations, and courier delivery updates.'
                : 'Review active and historical consignments, export documentation, and freight milestones.'}
          </p>
        </div>
        <Link
          href="/portal/catalog"
          className="inline-flex items-center gap-1.5 bg-forest hover:bg-forest-dark text-white text-[13.5px] font-medium px-4 py-2 rounded self-start transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>New Order</span>
        </Link>
      </div>

      {myOrders.length === 0 ? (
        <div className="bg-white border border-hairline rounded p-12 text-center">
          <p className="font-heading font-semibold text-[16px] text-ink mb-1">
            No orders placed yet
          </p>
          <p className="text-[13.5px] text-ink-secondary mb-4">
            {caps.isIndividual
              ? 'Browse our product catalog to place your first order.'
              : 'Browse our product catalog to submit your first commercial purchase order.'}
          </p>
          <Link
            href="/portal/catalog"
            className="inline-flex items-center gap-2 bg-forest text-white text-[13px] font-medium px-4 py-2 rounded"
          >
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="bg-white border border-hairline rounded overflow-hidden">
          {/* Mobile Card View */}
          <div className="md:hidden divide-y divide-hairline">
            {myOrders.map((o) => {
              const rowProfile = resolveOrderFulfillment(o, currentBuyer);
              return (
                <div key={o.id} className="p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-forest text-[14px]">{o.id}</span>
                      <span
                        className={`text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                          rowProfile.isDomestic
                            ? 'text-forest bg-sage/70'
                            : rowProfile.isIndividual
                              ? 'text-amber-800 bg-amber-50 border border-amber-200'
                              : 'text-ink-secondary bg-offwhite border border-hairline'
                        }`}
                      >
                        {rowProfile.shortBadge}
                      </span>
                    </div>
                    <Badge status={o.statusLabel} />
                  </div>

                  <div>
                    <div className="font-medium text-ink text-[14.5px]">
                      <OrderProductSummary order={o} />
                    </div>
                    <p className="text-[12px] text-ink-secondary mt-0.5">
                      Volume: <span className="font-medium text-ink tabular-nums">{o.quantity}</span>
                      {o.orderTotal && (
                        <>
                          {' '}&bull; Total:{' '}
                          <span className="font-medium text-ink tabular-nums">{o.orderTotal}</span>
                        </>
                      )}
                      {' '}&bull; {rowProfile.destinationLabel}:{' '}
                      <span className="text-ink">{o.destination || '—'}</span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-[12px] text-ink-secondary pt-1 border-t border-hairline/60">
                    <span className="tabular-nums">Date: {o.orderDate}</span>
                    <Badge status={o.paymentStatus} />
                  </div>

                  <Link
                    href={`/portal/orders/${o.id}`}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-[12.5px] font-medium text-forest bg-sage/50 hover:bg-sage rounded border border-forest/20 transition-colors"
                  >
                    <span>{trackLabelForMode(rowProfile.fulfillmentMode)}</span>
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
                  <th className="py-3.5 px-4 font-medium">Total</th>
                  <th className="py-3.5 px-4 font-medium">Order Date</th>
                  <th className="py-3.5 px-4 font-medium">
                    {caps.isDomestic
                      ? 'Delivery Location'
                      : caps.isIndividual
                        ? 'Delivery Address'
                        : 'Destination'}
                  </th>
                  <th className="py-3.5 px-4 font-medium">Payment</th>
                  <th className="py-3.5 px-4 font-medium">Status</th>
                  <th className="py-3.5 px-5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {myOrders.map((o) => {
                  const rowProfile = resolveOrderFulfillment(o, currentBuyer);
                  return (
                    <tr key={o.id} className="hover:bg-offwhite/50 transition-colors">
                      <td className="py-3.5 px-5 font-medium text-forest whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span>{o.id}</span>
                          <span
                            className={`text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded ${
                              rowProfile.isDomestic
                                ? 'text-forest bg-sage/70'
                                : rowProfile.isIndividual
                                  ? 'text-amber-800 bg-amber-50 border border-amber-200'
                                  : 'text-ink-secondary bg-offwhite border border-hairline'
                            }`}
                          >
                            {rowProfile.shortBadge}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-ink max-w-[260px]">
                        <OrderProductSummary order={o} />
                      </td>
                      <td className="py-3.5 px-4 text-ink-secondary whitespace-nowrap tabular-nums">
                        {o.quantity}
                      </td>
                      <td className="py-3.5 px-4 text-ink font-medium whitespace-nowrap tabular-nums">
                        {o.orderTotal || '—'}
                      </td>
                      <td className="py-3.5 px-4 text-ink-secondary whitespace-nowrap tabular-nums">
                        {o.orderDate}
                      </td>
                      <td className="py-3.5 px-4 text-ink-secondary whitespace-nowrap">
                        {o.destination || '—'}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <Badge status={o.paymentStatus} />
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
