import React from 'react';
import {
  SHIPMENT_MILESTONES,
  DOMESTIC_MILESTONES,
  AIR_PARCEL_MILESTONES,
} from '@/lib/constants';
import { OrderFulfillmentProfile } from '@/lib/buyer-capabilities';
import { MilestoneIndex, MarketType } from '@/types';
import { Check, Truck, Anchor, Plane, Store } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface MilestoneStepperProps {
  currentIndex: MilestoneIndex;
  marketType?: MarketType;
  profile?: OrderFulfillmentProfile;
  className?: string;
}

export function MilestoneStepper({
  currentIndex,
  marketType = 'international',
  profile,
  className,
}: MilestoneStepperProps) {
  const mode =
    profile?.fulfillmentMode ||
    (marketType === 'domestic' ? 'domestic_road' : 'ocean_export');

  const milestones =
    profile?.milestones ||
    (mode === 'domestic_road'
      ? DOMESTIC_MILESTONES
      : mode === 'air_parcel'
      ? AIR_PARCEL_MILESTONES
      : SHIPMENT_MILESTONES);

  const title =
    profile?.stepperTitle ||
    (mode === 'domestic_road'
      ? 'Cold-Chain Road Delivery Progress'
      : mode === 'air_parcel'
      ? 'International Air Parcel Progress'
      : 'Export Consignment & Freight Progress');

  const badge =
    profile?.stepperBadge ||
    (mode === 'domestic_road'
      ? 'Ghana Domestic'
      : mode === 'air_parcel'
      ? 'Air Express'
      : 'Commercial Export');

  const maxIndex = milestones.length - 1;
  const isFiveStage = milestones.length === 5;

  return (
    <div className={cn('bg-white border border-hairline rounded p-5 sm:p-6', className)}>
      <div className="flex items-center justify-between gap-2 mb-5">
        <h3 className="font-heading font-semibold text-[15.5px] text-ink flex items-center gap-2">
          {profile?.isDepotPickup ? (
            <Store className="w-4 h-4 text-forest shrink-0" />
          ) : mode === 'domestic_road' ? (
            <Truck className="w-4 h-4 text-forest shrink-0" />
          ) : mode === 'air_parcel' ? (
            <Plane className="w-4 h-4 text-forest shrink-0" />
          ) : (
            <Anchor className="w-4 h-4 text-forest shrink-0" />
          )}
          <span>{title}</span>
        </h3>
        <span className="text-[11px] font-bold uppercase tracking-wider text-forest bg-sage/60 px-2.5 py-0.5 rounded shrink-0">
          {badge}
        </span>
      </div>

      <div
        className={cn(
          'grid grid-cols-1 sm:grid-cols-2 gap-3',
          isFiveStage ? 'lg:grid-cols-5' : 'lg:grid-cols-6'
        )}
      >
        {milestones.map((step, i) => {
          const isCompleted = i < currentIndex || (currentIndex >= maxIndex && i === maxIndex);
          const isCurrent = i === currentIndex && currentIndex < maxIndex;

          return (
            <div
              key={step}
              className={cn(
                'flex lg:flex-col items-start gap-3 lg:gap-2 p-3.5 rounded border transition-colors',
                isCurrent
                  ? 'border-forest bg-sage/45'
                  : isCompleted
                  ? 'border-sage-dark bg-sage/80'
                  : 'border-hairline bg-offwhite/40'
              )}
            >
              <div
                className={cn(
                  'w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0 transition-colors',
                  isCurrent
                    ? 'bg-forest text-white'
                    : isCompleted
                    ? 'bg-forest text-white'
                    : 'bg-white border border-hairline text-ink-secondary'
                )}
              >
                {isCompleted ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : i + 1}
              </div>
              <div className="min-w-0">
                <p
                  className={cn(
                    'text-[12.5px] font-semibold leading-snug truncate sm:whitespace-normal',
                    isCurrent || isCompleted ? 'text-ink' : 'text-ink-secondary'
                  )}
                >
                  {step}
                </p>
                <p
                  className={cn(
                    'text-[11px] mt-0.5 font-medium',
                    isCurrent
                      ? 'text-forest'
                      : isCompleted
                      ? 'text-ink-secondary'
                      : 'text-ink-secondary/70'
                  )}
                >
                  {isCurrent ? 'Current Stage' : isCompleted ? 'Completed' : 'Upcoming'}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}