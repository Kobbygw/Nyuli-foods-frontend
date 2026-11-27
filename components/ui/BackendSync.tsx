'use client';

import { useEffect } from 'react';
import { usePlatformStore } from '@/lib/store';

export function BackendSync() {
  const { syncFromBackend } = usePlatformStore();

  useEffect(() => {
    syncFromBackend();
  }, [syncFromBackend]);

  return null;
}
