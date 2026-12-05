import React from 'react';
import { LogisticsDetails, MarketType } from '@/types';
import { OrderFulfillmentProfile } from '@/lib/buyer-capabilities';
import { Ship, Calendar, Box, Hash, Truck, MapPin, Navigation, Plane, Store } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface LogisticsCardProps {
  logistics: LogisticsDetails;
  marketType?: MarketType;
  profile?: OrderFulfillmentProfile;
  digitalAddress?: string;
  deliveryMethod?: string;
  destination?: string;
  className?: string;
}

export function LogisticsCard({
  logistics,
  marketType = 'international',
  profile,
  digitalAddress,
  deliveryMethod,
  destination,
  className,
}: LogisticsCardProps) {
  const mode =
    profile?.fulfillmentMode ||
    (marketType === 'domestic' ? 'domestic_road' : 'ocean_export');
  const isDomestic = mode === 'domestic_road';
  const isAirParcel = mode === 'air_parcel';
  const hasDetails = Boolean(logistics.carrier || logistics.containerNo || logistics.trackingRef);

  const cardTitle =
    profile?.logisticsCardTitle ||
    (isDomestic
      ? 'Road Cold-Chain Logistics'
      : isAirParcel
      ? 'Air Express Parcel Logistics'
      : 'Export Freight & Carrier Logistics');

  const cardBadge =
    profile?.logisticsBadge ||
    (isDomestic ? 'Domestic Ghana' : isAirParcel ? 'Air Express' : 'Commercial Export');

  const carrierLabel =
    profile?.carrierLabel ||
    (isDomestic
      ? 'Cold-Chain Carrier / Van'
      : isAirParcel
      ? 'Air Express Courier / Airline'
      : 'Shipping Line / Carrier');

  const unitIdLabel =
    profile?.unitIdLabel ||
    (isDomestic
      ? 'Vehicle Plate / Van Reg'
      : isAirParcel
      ? 'Air Waybill (AWB) Number'
      : 'Container / Reefer Number');

  const unitIdPending =
    profile?.unitIdPendingText ||
    (isDomestic
      ? 'Assigned at dispatch'
      : isAirParcel
      ? 'Assigned at air clearance'
      : 'Pending container allocation');

  const trackingLabel =
    profile?.trackingRefLabel ||
    (isDomestic
      ? 'Delivery Waybill Ref'
      : isAirParcel
      ? 'Courier Tracking Number'
      : 'Booking / Tracking Ref');

  const dispatchLabel =
    profile?.dispatchLabel || (isDomestic ? 'Dispatch Date' : 'Dispatch Date');
  const etaLabel =
    profile?.etaLabel ||
    (isDomestic
      ? 'Expected Delivery'
      : isAirParcel
      ? 'Estimated Delivery'
      : 'Estimated Port Arrival');

  const isDepotPickup = Boolean(profile?.isDepotPickup);
  const ModeIcon = isDepotPickup ? Store : isDomestic ? Truck : isAirParcel ? Plane : Ship;

  return (
    <div className={cn('bg-white border border-hairline rounded p-6 shadow-2xs', className)}>
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2">
          <ModeIcon className="w-4 h-4 text-forest shrink-0" />
          <h3 className="font-heading font-semibold text-[15.5px] text-ink">{cardTitle}</h3>
        </div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-forest bg-sage/60 px-2 py-0.5 rounded shrink-0">
          {cardBadge}
        </span>
      </div>

      <dl className="divide-y divide-hairline text-[13.5px]">
        {/* Carrier */}
        <div className="py-2.5 flex items-center justify-between gap-4">
          <dt className="text-ink-secondary flex items-center gap-2">
            <ModeIcon className="w-3.5 h-3.5 text-ink-secondary/70" />
            <span>{carrierLabel}</span>
          </dt>
          <dd className="font-medium text-ink text-right">
            {logistics.carrier || 'Pending Assignment'}
          </dd>
        </div>

        {/* Unit / AWB / Container */}
        <div className="py-2.5 flex items-center justify-between gap-4">
          <dt className="text-ink-secondary flex items-center gap-2">
            <Box className="w-3.5 h-3.5 text-ink-secondary/70" />
            <span>{unitIdLabel}</span>
          </dt>
          <dd className="font-medium text-ink tabular-nums text-right">
            {logistics.containerNo || unitIdPending}
          </dd>
        </div>

        {/* Tracking Ref */}
        {logistics.trackingRef && (
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-ink-secondary flex items-center gap-2">
              <Hash className="w-3.5 h-3.5 text-ink-secondary/70" />
              <span>{trackingLabel}</span>
            </dt>
            <dd className="font-medium text-forest tabular-nums text-right">
              {logistics.trackingRef}
            </dd>
          </div>
        )}

        {/* Destination */}
        {destination && (
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-ink-secondary flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-ink-secondary/70" />
              <span>{profile?.destinationLabel || 'Destination'}</span>
            </dt>
            <dd className="font-medium text-ink text-right max-w-[210px] truncate">
              {destination}
            </dd>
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
        {deliveryMethod && (
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-ink-secondary flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-ink-secondary/70" />
              <span>Fulfillment Method</span>
            </dt>
            <dd className="font-medium text-ink text-right max-w-[210px] truncate">
              {deliveryMethod}
            </dd>
          </div>
        )}

        {/* Dispatch Date */}
        {logistics.dispatchDate && (
          <div className="py-2.5 flex items-center justify-between gap-4">
            <dt className="text-ink-secondary flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-ink-secondary/70" />
              <span>{dispatchLabel}</span>
            </dt>
            <dd className="text-ink tabular-nums">{logistics.dispatchDate}</dd>
          </div>
        )}

        {/* ETA */}
        {logistics.eta && (
          <div className="py-2.5 flex items-center justify-between gap-4 bg-sage/30 px-3 -mx-3 rounded mt-2">
            <dt className="font-medium text-forest flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-forest" />
              <span>{etaLabel}</span>
            </dt>
            <dd className="font-semibold text-ink tabular-nums">{logistics.eta}</dd>
          </div>
        )}
      </dl>

      {!hasDetails && (
        <p className="text-[12.5px] text-ink-secondary leading-relaxed mt-3 pt-3 border-t border-hairline">
          {isDepotPickup
            ? 'Cold-room staging and pickup release details will appear here once your order is ready for collection.'
            : isDomestic
            ? 'Cold-chain vehicle and dispatch schedule details will appear here once assigned by Kumasi Operations.'
            : isAirParcel
            ? 'Air courier and Air Waybill (AWB) tracking details will appear here once your parcel is cleared for flight dispatch.'
            : 'Carrier, vessel, and container allocation details will appear here once dispatch scheduling is confirmed by Export Operations.'}
        </p>
      )}
    </div>
  );
}