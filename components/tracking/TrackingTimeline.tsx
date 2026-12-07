'use client';

import React, { useState } from 'react';
import { TimelineEvent } from '@/types';
import { OrderFulfillmentProfile } from '@/lib/buyer-capabilities';
import { cn } from '@/lib/utils';
import {
  MapPin,
  Clock,
  Thermometer,
  ClipboardList,
  ClipboardCheck,
  Snowflake,
  FileCheck2,
  Truck,
  Plane,
  Ship,
  Store,
  CreditCard,
  PackageCheck,
  XCircle,
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export interface TrackingTimelineProps {
  timeline: TimelineEvent[];
  profile?: OrderFulfillmentProfile;
  destination?: string;
  statusLabel?: string;
  className?: string;
}

const TEMP_NOTE_RE = /\s*\(Cold-chain temp:\s*([^)]+)\)\s*/i;

function formatDisplayDate(rawDate?: string): string {
  if (!rawDate) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(rawDate.trim());
  if (!match) return rawDate;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  if (monthIdx < 0 || monthIdx > 11) return rawDate;
  return `${months[monthIdx]} ${day}, ${year}`;
}

function extractNoteAndTemp(rawNote?: string): { cleanNote: string; tempReading: string | null } {
  const text = (rawNote || '').trim();
  if (!text) return { cleanNote: '', tempReading: null };
  const match = TEMP_NOTE_RE.exec(text);
  if (!match) return { cleanNote: text, tempReading: null };
  const tempReading = match[1].trim();
  const cleanNote = text.replace(TEMP_NOTE_RE, ' ').replace(/\s{2,}/g, ' ').trim();
  return { cleanNote, tempReading };
}

function resolveCheckpointIcon(
  status: string,
  profile?: OrderFulfillmentProfile
): React.ComponentType<{ className?: string }> {
  const s = (status || '').trim().toLowerCase();

  if (s.includes('cancelled')) return XCircle;
  if (s.includes('late payment')) return AlertTriangle;
  if (s.includes('payment') || s.includes('paystack') || s.includes('deposit') || s.includes('paid')) {
    return CreditCard;
  }
  if (s.includes('delivered') || s.includes('collected') || s.includes('completed')) {
    return PackageCheck;
  }
  if (s.includes('customs') || s.includes('export doc') || s.includes('phytosanitary') || s.includes('quote')) {
    return FileCheck2;
  }
  if (
    s.includes('packhouse') ||
    s.includes('freezing') ||
    s.includes('cold') ||
    s.includes('processing') ||
    s.includes('packed') ||
    s.includes('staged')
  ) {
    return Snowflake;
  }
  if (
    s.includes('dispatch') ||
    s.includes('transit') ||
    s.includes('delivery') ||
    s.includes('vessel') ||
    s.includes('ship') ||
    s.includes('sea') ||
    s.includes('air') ||
    s.includes('flight') ||
    s.includes('courier') ||
    s.includes('pickup') ||
    s.includes('ready for') ||
    s.includes('loading')
  ) {
    if (profile?.isDepotPickup) return Store;
    if (profile?.isAirParcel) return Plane;
    if (profile?.isDomestic) return Truck;
    if (s.includes('air') || s.includes('flight')) return Plane;
    if (s.includes('van') || s.includes('road')) return Truck;
    return Ship;
  }
  if (s.includes('confirmed')) return ClipboardCheck;
  if (s.includes('submitted') || s.includes('received')) return ClipboardList;

  // Fallback icon matched to the order's fulfillment profile
  if (profile?.isDepotPickup) return Store;
  if (profile?.isAirParcel) return Plane;
  if (profile?.isDomestic) return Truck;
  return Ship;
}

export function TrackingTimeline({
  timeline,
  profile,
  destination,
  statusLabel,
  className,
}: TrackingTimelineProps) {
  const [expanded, setExpanded] = useState(false);

  const isDepotPickup = Boolean(profile?.isDepotPickup);
  const isDomestic = Boolean(profile?.isDomestic);
  const isAirParcel = Boolean(profile?.isAirParcel);
  const normalizedStatus = (statusLabel || '').trim().toLowerCase();

  // Dynamic tier-aware header, corridor & guidance copy
  const headerTitle = isDepotPickup
    ? 'Pickup Activity Timeline'
    : isDomestic
    ? 'Delivery Activity Timeline'
    : isAirParcel
    ? 'Air-Parcel Tracking Timeline'
    : 'Consignment Tracking Timeline';

  const RouteModeIcon = isDepotPickup
    ? Store
    : isDomestic
    ? Truck
    : isAirParcel
    ? Plane
    : Ship;

  const originLabel = isDepotPickup
    ? 'NYULI Packhouse, Kumasi'
    : isDomestic || isAirParcel
    ? 'Kumasi Packhouse'
    : 'Port of Tema';

  const destLabel = (destination || '').trim();

  const emptyMessage = isDepotPickup
    ? 'No pickup updates logged for this order yet.'
    : isDomestic
    ? 'No delivery updates logged for this order yet.'
    : isAirParcel
    ? 'No air-parcel updates logged for this order yet.'
    : 'No tracking updates logged for this consignment yet.';

  const pendingHint = isDepotPickup
    ? 'Next step: NYULI Packhouse confirms your order and notifies you as soon as your cartons are staged for cold-store collection.'
    : isDomestic
    ? 'Next step: NYULI Kumasi Operations confirms your order and schedules your refrigerated van delivery.'
    : isAirParcel
    ? 'Next step: NYULI Operations confirms air-freight handling and issues your express dispatch schedule.'
    : 'Next step: NYULI Export Desk confirms your consignment, issues proforma terms, and schedules packhouse stuffing.';

  if (!timeline || timeline.length === 0) {
    return (
      <div
        className={cn(
          'bg-white border border-hairline rounded p-6 text-[13.5px] text-ink-secondary shadow-2xs',
          className
        )}
      >
        {emptyMessage}
      </div>
    );
  }

  const COLLAPSE_THRESHOLD = 6;
  const hasOverflow = timeline.length > COLLAPSE_THRESHOLD;
  const visibleEvents = hasOverflow && !expanded ? timeline.slice(0, COLLAPSE_THRESHOLD) : timeline;
  const hiddenCount = timeline.length - visibleEvents.length;

  return (
    <div
      className={cn(
        'bg-white border border-hairline rounded overflow-hidden shadow-2xs',
        className
      )}
    >
      {/* Dynamic Header & Corridor Strip */}
      <div className="px-5 sm:px-6 py-4 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-heading font-semibold text-[15.5px] text-ink">
              {headerTitle}
            </h3>
            {profile?.shortBadge && (
              <span className="text-[10.5px] font-semibold uppercase tracking-wider text-forest bg-sage/60 px-2 py-0.5 rounded">
                {profile.shortBadge}
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-ink-secondary">
            <RouteModeIcon className="w-3.5 h-3.5 text-forest shrink-0" />
            <span className="font-medium text-ink">{originLabel}</span>
            {!isDepotPickup && destLabel && (
              <>
                <ArrowRight className="w-3 h-3 text-ink-muted shrink-0" />
                <span className="font-medium text-ink truncate max-w-[260px]">{destLabel}</span>
              </>
            )}
          </div>
        </div>

        <span className="text-[12px] text-ink-secondary tabular-nums self-start sm:self-center">
          {timeline.length} checkpoint{timeline.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Contextual Pending / Cancelled Status Guidance */}
      {normalizedStatus === 'pending confirmation' && (
        <div className="px-5 sm:px-6 py-3 bg-offwhite border-b border-hairline text-[12.5px] text-ink-secondary leading-relaxed">
          {pendingHint}
        </div>
      )}
      {normalizedStatus === 'cancelled' && (
        <div className="px-5 sm:px-6 py-3 bg-red-50/70 border-b border-red-200 text-[12.5px] text-red-900 font-medium">
          Order cancelled — fulfillment and cold-chain dispatch have been stopped.
        </div>
      )}

      {/* Connected Vertical Route Rail */}
      <div className="p-5 sm:p-6">
        <ol className="space-y-0">
          {visibleEvents.map((ev, idx) => {
            const isLatest = idx === 0;
            const isLastVisible = idx === visibleEvents.length - 1;
            const statusLower = (ev.status || '').trim().toLowerCase();
            const isAlert =
              statusLower.includes('cancelled') || statusLower.includes('late payment');
            const isCompletedStage =
              statusLower.includes('delivered') || statusLower.includes('collected');

            const Icon = resolveCheckpointIcon(ev.status, profile);
            const cleanTime = (ev.time || '').trim();
            const showTime = Boolean(cleanTime && cleanTime.toLowerCase() !== 'just now');
            const displayDate = formatDisplayDate(ev.date);
            const { cleanNote, tempReading } = extractNoteAndTemp(ev.note);

            const latestTag = isAlert
              ? statusLower.includes('cancelled')
                ? 'Cancelled'
                : 'Attention'
              : isCompletedStage
              ? isDepotPickup
                ? 'Collected'
                : 'Delivered'
              : 'Current Checkpoint';

            return (
              <li
                key={`${ev.date}-${ev.status}-${idx}`}
                className="flex flex-col sm:flex-row gap-2 sm:gap-4"
              >
                {/* Left Timestamp Column (Desktop) */}
                <div className="hidden sm:flex sm:w-[108px] shrink-0 flex-col items-end text-right pt-1.5 tabular-nums">
                  <span
                    className={cn(
                      'text-[12px] font-semibold leading-tight',
                      isLatest ? 'text-ink' : 'text-ink-secondary'
                    )}
                  >
                    {displayDate}
                  </span>
                  {showTime && (
                    <span className="text-[11px] text-ink-muted mt-0.5">{cleanTime}</span>
                  )}
                </div>

                {/* Center Vertical Route Rail + Icon Checkpoint Tile */}
                <div className="flex gap-3.5 sm:gap-4 flex-1 min-w-0">
                  <div className="flex flex-col items-center shrink-0">
                    <div
                      className={cn(
                        'w-8 h-8 rounded-md flex items-center justify-center shrink-0 border transition-colors',
                        isAlert
                          ? isLatest
                            ? 'bg-red-700 text-white border-red-700 shadow-xs'
                            : 'bg-red-50 text-red-700 border-red-200'
                          : isLatest
                          ? 'bg-forest text-white border-forest shadow-xs'
                          : 'bg-white text-forest border-forest/30'
                      )}
                    >
                      <Icon className="w-4 h-4 stroke-[2]" />
                    </div>
                    {!isLastVisible && (
                      <div
                        className={cn(
                          'w-[2px] flex-1 min-h-[26px] my-1',
                          isAlert
                            ? 'bg-red-200'
                            : isLatest
                            ? 'bg-forest/35'
                            : 'bg-hairline'
                        )}
                      />
                    )}
                  </div>

                  {/* Right Checkpoint Card / Details */}
                  <div
                    className={cn(
                      'flex-1 min-w-0',
                      !isLastVisible ? 'pb-5' : 'pb-0.5'
                    )}
                  >
                    <div
                      className={cn(
                        'rounded-md transition-colors',
                        isLatest
                          ? isAlert
                            ? 'bg-red-50/60 border border-red-200 p-3.5 sm:p-4'
                            : 'bg-sage/20 border border-forest/25 p-3.5 sm:p-4'
                          : 'pt-0.5'
                      )}
                    >
                      {/* Mobile Inline Timestamp */}
                      <div className="sm:hidden flex items-center gap-1 text-[11.5px] text-ink-secondary tabular-nums mb-1">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>
                          {displayDate}
                          {showTime ? ` · ${cleanTime}` : ''}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p
                          className={cn(
                            'text-[14px] font-semibold leading-snug',
                            isAlert ? 'text-red-800' : 'text-ink'
                          )}
                        >
                          {ev.status}
                        </p>
                        {isLatest && (
                          <span
                            className={cn(
                              'text-[10.5px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded border',
                              isAlert
                                ? 'bg-red-100 text-red-800 border-red-200'
                                : 'bg-white text-forest border-forest/25'
                            )}
                          >
                            {latestTag}
                          </span>
                        )}
                      </div>

                      {/* Location + Extracted Cold-Chain Temperature Pill */}
                      {(ev.location || tempReading) && (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-1.5">
                          {ev.location && (
                            <div
                              className={cn(
                                'inline-flex items-center gap-1 text-[12.5px] font-medium',
                                isAlert ? 'text-red-700' : 'text-forest'
                              )}
                            >
                              <MapPin className="w-3.5 h-3.5 shrink-0" />
                              <span>{ev.location}</span>
                            </div>
                          )}
                          {tempReading && (
                            <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-forest bg-white border border-forest/25 px-2 py-0.5 rounded tabular-nums">
                              <Thermometer className="w-3 h-3 shrink-0" />
                              <span>{tempReading}</span>
                            </span>
                          )}
                        </div>
                      )}

                      {cleanNote && (
                        <p className="text-[13px] text-ink-secondary mt-1.5 leading-relaxed">
                          {cleanNote}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>

        {hasOverflow && (
          <div className="mt-4 pt-3 border-t border-hairline flex justify-center">
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-forest hover:underline cursor-pointer"
            >
              {expanded ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Show fewer checkpoints</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Show {hiddenCount} earlier checkpoint{hiddenCount === 1 ? '' : 's'}</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
