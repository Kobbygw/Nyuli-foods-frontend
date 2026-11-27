'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePlatformStore } from '@/lib/store';
import { Badge } from '@/components/ui/Badge';
import { useToast } from '@/components/ui/Toast';
import { ArrowRight, Truck, RefreshCw } from 'lucide-react';

export default function BuyerShipmentsPage() {
  const { orders, buyers, user, syncFromBackend } = usePlatformStore();
  const { showToast } = useToast();
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    setSyncing(true);
    syncFromBackend().finally(() => setSyncing(false));
  }, [syncFromBackend]);

  const activeBuyerId = user.buyerId || buyers.find((b) => b.email === user.email)?.id;
  const myShipments = orders.filter(
    (o) =>
      (o.buyerId === activeBuyerId || (user.company && o.buyerCompany === user.company)) &&
      (o.milestoneIndex >= 3 || o.statusLabel === 'Dispatched' || o.statusLabel === 'Delivered')
  );

  const handleManualSync = async () => {
    setSyncing(true);
    try {
      await syncFromBackend();
      showToast('Shipments ledger updated from Port of Tema.');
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
          <h2 className="font-heading font-semibold text-[22px] text-ink">Active Shipments</h2>
          <p className="text-[14px] text-ink-secondary">
            Track dispatched ocean freight, container reefer status, and arrival dates ex-Port of Tema.
          </p>
        </div>

        <button
          type="button"
          onClick={handleManualSync}
          disabled={syncing}
          className="text-[12px] font-medium text-ink hover:text-forest border border-hairline bg-white hover:bg-offwhite px-3 py-1.5 rounded transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-forest' : 'text-forest'}`} />
          <span>{syncing ? 'Syncing...' : 'Sync Shipments'}</span>
        </button>
      </div>

      {myShipments.length === 0 ? (
        <div className="bg-white border border-hairline rounded p-12 text-center shadow-2xs">
          <div className="w-12 h-12 rounded-full bg-sage text-forest mx-auto flex items-center justify-center mb-4">
            <Truck className="w-6 h-6" />
          </div>
          <p className="font-heading font-semibold text-[16px] text-ink mb-1">
            No active shipments in transit right now
          </p>
          <p className="text-[13.5px] text-ink-secondary mb-4">
            Dispatched consignments with assigned ocean carriers will appear here once loaded onto container vessels.
          </p>
          <Link
            href="/portal/orders"
            className="border border-forest text-forest hover:bg-sage/40 text-[13px] font-medium px-4 py-2 rounded transition-colors inline-block"
          >
            View All Consignments
          </Link>
        </div>
      ) : (
        <div className="bg-white border border-hairline rounded overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13.5px]">
              <thead>
                <tr className="bg-offwhite border-b border-hairline text-[11.5px] uppercase tracking-wider text-ink-secondary">
                  <th className="py-3.5 px-5 font-medium">Order ID</th>
                  <th className="py-3.5 px-4 font-medium">Product</th>
                  <th className="py-3.5 px-4 font-medium">Quantity</th>
                  <th className="py-3.5 px-4 font-medium">Shipping Line</th>
                  <th className="py-3.5 px-4 font-medium">Container #</th>
                  <th className="py-3.5 px-4 font-medium">Est. Arrival</th>
                  <th className="py-3.5 px-4 font-medium">Status</th>
                  <th className="py-3.5 px-5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {myShipments.map((o) => (
                  <tr key={o.id} className="hover:bg-offwhite/50 transition-colors">
                    <td className="py-3.5 px-5 font-medium text-forest whitespace-nowrap">
                      {o.id}
                    </td>
                    <td className="py-3.5 px-4 text-ink">{o.product}</td>
                    <td className="py-3.5 px-4 text-ink-secondary whitespace-nowrap tabular-nums">
                      {o.quantity}
                    </td>
                    <td className="py-3.5 px-4 text-ink font-medium whitespace-nowrap">
                      {o.logistics?.carrier || 'Pending Booking'}
                    </td>
                    <td className="py-3.5 px-4 text-ink-secondary tabular-nums whitespace-nowrap">
                      {o.logistics?.containerNo || '—'}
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
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
