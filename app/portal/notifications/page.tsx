'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePlatformStore } from '@/lib/store';
import { Bell, CheckCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function BuyerNotificationsPage() {
  const { user, notifications, markNotificationRead, markAllNotificationsRead, syncFromBackend } =
    usePlatformStore();

  useEffect(() => {
    void syncFromBackend();
  }, [syncFromBackend]);

  const myNotifs = notifications.filter((n) => n.role === user.role);

  return (
    <div className="max-w-[780px] space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-heading font-semibold text-[20px] text-ink">
            Notification Center
          </h2>
          <p className="text-[13px] text-ink-secondary">
            Real-time updates regarding your order progress, dispatch schedules, and document uploads.
          </p>
        </div>
        {myNotifs.length > 0 && (
          <button
            type="button"
            onClick={() => markAllNotificationsRead(user.role)}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-forest hover:underline"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      <div className="bg-white border border-hairline rounded divide-y divide-hairline overflow-hidden">
        {myNotifs.length === 0 ? (
          <div className="p-12 text-center text-ink-secondary text-[13.5px]">
            <Bell className="w-6 h-6 text-ink-secondary/50 mx-auto mb-2" />
            <p>You have no notifications at this time.</p>
          </div>
        ) : (
          myNotifs.map((n) => (
            <Link
              key={n.id}
              href={n.route || '/portal/dashboard'}
              onClick={() => markNotificationRead(n.id)}
              className={cn(
                'block p-5 hover:bg-offwhite transition-colors',
                !n.read && 'bg-sage/20 border-l-2 border-l-forest'
              )}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-[14px] font-semibold text-ink">{n.title}</p>
                    {!n.read && (
                      <span className="text-[10.5px] font-semibold uppercase tracking-wider text-forest">
                        Unread
                      </span>
                    )}
                  </div>
                  <p className="text-[13px] text-ink-secondary mt-1 leading-snug">{n.desc}</p>
                  <p className="text-[11.5px] text-ink-secondary/70 mt-2">{n.time}</p>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
