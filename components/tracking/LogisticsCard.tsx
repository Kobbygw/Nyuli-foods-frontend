import React from 'react';
import { LogisticsDetails, MarketType } from '@/types';
import { Ship, Calendar, Box, Hash, Truck, MapPin, Navigation } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface LogisticsCardProps {
  logistics: LogisticsDetails;
  marketType?: MarketType;
  digitalAddress?: string;
  deliveryMethod?: string;
  destination?: string;
  className?: string;
}

export function LogisticsCard({
  logistics,
  marketType = 'international',
  digitalAddress,
  deliveryMethod,
  destination,
  className,
}: LogisticsCardProps) {
  const isDomestic = marketType === 'domestic';
  const hasDetails = Boolean(logistics.carrier || logistics.containerNo || logistics.trackingRef);

  return (
    <div className={cn('bg-white border border-hairline rounded p-6 shadow-2xs', className)}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {isDomestic ? (
            <Truck className="w-4 h-4 text-forest" />
          ) : (
            <Ship className="w-4 h-4 text-forest" />
          )}
          <h3 className="font-heading font-semibold text-[15.5px] text-ink">
            {isDomestic ? 'Road Cold-Chain Logistics' : 'Ocean Freight & Logistics'}
          </h3>
        </div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-forest bg-sage/60 px-2 py-0.5 rounded">
          {isDomestic ? 'Domestic Ghana' : 'Maritime Export'}
        </span>
      </div>

      <dl className="divide-y divide-hairline text-[13.5px]">
        {/* Carrier / Van */}
        <div className="py-2.5 flex items-center justify-between gap-4">
          <dt className="text-ink-secondary flex items-center gap-2">
            {isDomestic ? (
              <Truck className="w-3.5 h-3.5 text-ink-secondary/70" />
            ) : (
              <Ship className="w-3.5 h-3.5 text-ink-secondary/70" />
            )}
            <span>{isDomestic ? 'Cold-Chain Carrier / Van' : 'Shipping Line'}</span>
          </dt>
          <dd className="font-medium text-ink">
            {logistics.carrier || (isDomestic ? 'NYULI Cold Fleet Dispatch' : '—')}
          </dd>
        </div>

        {/* Container No or Vehicle Plate */}
        <div className="py-2.5 flex items-center justify-between gap-4">
          <dt className="text-ink-secondary flex items-center gap-2">
            <Box className="w-3.5 h-3.5 text-ink-secondary/70" />
            <span>{isDomestic ? 'Vehicle Plate / Van Reg' : 'Container Number'}</span>
          </dt>
          <dd className="font-medium text-ink tabular-nums">
            {logistics.containerNo || (isDomestic ? 'Assigned at dispatch' : 'Pending seal')}
          </dd>
        </div>

        {/* Tracking Ref / Waybill */}
        {logistics.trackingRef && (
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-ink-secondary flex items-center gap-2">
              <Hash className="w-3.5 h-3.5 text-ink-secondary/70" />
              <span>{isDomestic ? 'Road Waybill Ref' : 'Carrier Tracking Ref'}</span>
            </dt>
            <dd className="font-medium text-forest tabular-nums">{logistics.trackingRef}</dd>
          </div>
        )}

        {/* Digital Address if Domestic */}
        {isDomestic && digitalAddress && (
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-ink-secondary flex items-center gap-2">
              <Navigation className="w-3.5 h-3.5 text-forest" />
              <span>GhanaPost Digital GPS</span>
            </dt>
            <dd className="font-mono font-semibold text-forest text-[13px]">{digitalAddress}</dd>
          </div>
        )}

        {/* Delivery Method */}
        {isDomestic && deliveryMethod && (
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-ink-secondary flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-ink-secondary/70" />
              <span>Fulfillment Method</span>
            </dt>
            <dd className="font-medium text-ink text-right max-w-[200px] truncate">
              {deliveryMethod}
            </dd>
          </div>
        )}

        {/* Dispatch Date */}
        {logistics.dispatchDate && (
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-ink-secondary flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-ink-secondary/70" />
              <span>{isDomestic ? 'Dispatch Schedule' : 'Dispatch Date'}</span>
            </dt>
            <dd className="text-ink tabular-nums">{logistics.dispatchDate}</dd>
          </div>
        )}

        {/* ETA */}
        {logistics.eta && (
          <div className="py-2.5 flex items-center justify-between gap-4 bg-sage/30 px-3 -mx-3 rounded mt-2">
            <dt className="font-medium text-forest flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-forest" />
              <span>{isDomestic ? 'Expected Delivery Window' : 'Estimated Port Arrival'}</span>
            </dt>
            <dd className="font-semibold text-ink tabular-nums">{logistics.eta}</dd>
          </div>
        )}
      </dl>

      {!hasDetails && !isDomestic && (
        <p className="text-[13px] text-ink-secondary leading-relaxed mt-3 pt-3 border-t border-hairline">
          Carrier and container details will be published here once dispatch scheduling is confirmed by the export operations desk.
        </p>
      )}
    </div>
  );
}