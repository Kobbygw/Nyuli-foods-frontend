'use client';

import { useEffect } from 'react';
import { usePlatformStore } from '@/lib/store';

export function BackendSync() {
  const userId = usePlatformStore((s) => s.user.id);
  const userRole = usePlatformStore((s) => s.user.role);
  const syncFromBackend = usePlatformStore((s) => s.syncFromBackend);

  // Re-sync whenever the app boots or the authenticated user changes (login/logout)
  useEffect(() => {
    void syncFromBackend();
  }, [userId, userRole, syncFromBackend]);

  return null;
}
