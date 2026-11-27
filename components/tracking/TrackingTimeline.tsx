import React from 'react';
import { TimelineEvent } from '@/types';
import { cn } from '@/lib/utils';
import { MapPin } from 'lucide-react';

export interface TrackingTimelineProps {
  timeline: TimelineEvent[];
  className?: string;
}

export function TrackingTimeline({ timeline, className }: TrackingTimelineProps) {
  if (!timeline || timeline.length === 0) {
    return (
      <div className={cn('bg-white border border-hairline rounded p-6 text-[13.5px] text-ink-secondary', className)}>
        No activity logged for this consignment yet.
      </div>
    );
  }

  return (
    <div className={cn('bg-white border border-hairline rounded p-6', className)}>
      <h3 className="font-heading font-semibold text-[15.5px] text-ink mb-5">
        Tracking Activity Timeline
      </h3>
      <div className="space-y-6 border-l-2 border-sage-dark pl-5 ml-2.5">
        {timeline.map((ev, idx) => (
          <div key={idx} className="relative group">
            {/* Timeline node dot */}
            <span
              className={cn(
                'w-3 h-3 rounded-full absolute -left-[27px] top-1.5 transition-transform group-hover:scale-125',
                idx === 0 ? 'bg-forest ring-4 ring-sage' : 'bg-sage-dark'
              )}
            />
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-[14px] font-semibold text-ink">{ev.status}</p>
              <span className="text-[12px] text-ink-secondary tabular-nums">
                {ev.date} · {ev.time}
              </span>
            </div>
            {ev.location && (
              <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-forest mt-0.5">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>{ev.location}</span>
              </div>
            )}
            <p className="text-[13.5px] text-ink-secondary mt-1.5 leading-relaxed">
              {ev.note}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
