import React from 'react';
import { TimelineEvent } from '@/types';
import { cn } from '@/lib/utils';
import { MapPin, Clock } from 'lucide-react';

export interface TrackingTimelineProps {
  timeline: TimelineEvent[];
  className?: string;
}

export function TrackingTimeline({ timeline, className }: TrackingTimelineProps) {
  if (!timeline || timeline.length === 0) {
    return (
      <div
        className={cn(
          'bg-white border border-hairline rounded p-6 text-[13.5px] text-ink-secondary',
          className
        )}
      >
        No activity logged for this consignment yet.
      </div>
    );
  }

  return (
    <div className={cn('bg-white border border-hairline rounded overflow-hidden shadow-2xs', className)}>
      <div className="px-6 py-4 border-b border-hairline flex items-center justify-between gap-2">
        <h3 className="font-heading font-semibold text-[15.5px] text-ink">
          Tracking Activity Timeline
        </h3>
        <span className="text-[12px] text-ink-secondary tabular-nums">
          {timeline.length} update{timeline.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="divide-y divide-hairline">
        {timeline.map((ev, idx) => {
          const isLatest = idx === 0;
          const statusLower = (ev.status || '').trim().toLowerCase();
          const isAlert =
            statusLower.includes('cancelled') || statusLower.includes('late payment');
          const cleanTime = (ev.time || '').trim();
          const showTime = Boolean(cleanTime && cleanTime.toLowerCase() !== 'just now');
          const timestampLabel = showTime
            ? `${ev.date} · ${cleanTime}`
            : ev.date || '—';

          return (
            <div
              key={`${ev.date}-${ev.status}-${idx}`}
              className={cn(
                'px-6 py-4 border-l-3 transition-colors',
                isAlert
                  ? 'border-l-red-600 bg-red-50/30'
                  : isLatest
                  ? 'border-l-forest bg-sage/20'
                  : 'border-l-hairline bg-white'
              )}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <p
                    className={cn(
                      'text-[14px] font-semibold',
                      isAlert ? 'text-red-800' : 'text-ink'
                    )}
                  >
                    {ev.status}
                  </p>
                  {isLatest && !isAlert && (
                    <span className="text-[10.5px] font-semibold uppercase tracking-wider text-forest bg-sage px-1.5 py-0.5 rounded">
                      Latest
                    </span>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 text-[12px] text-ink-secondary tabular-nums">
                  <Clock className="w-3 h-3 shrink-0" />
                  <span>{timestampLabel}</span>
                </span>
              </div>

              {ev.location && (
                <div
                  className={cn(
                    'flex items-center gap-1.5 text-[12.5px] font-medium mt-1',
                    isAlert ? 'text-red-700' : 'text-forest'
                  )}
                >
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>{ev.location}</span>
                </div>
              )}

              {ev.note && (
                <p className="text-[13.5px] text-ink-secondary mt-1.5 leading-relaxed">
                  {ev.note}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
