'use client';

import { api } from './api';
import { usePlatformStore } from './store';
import { emptyUser } from '@/types';

/**
 * Completely purges all session traces (server cookies, client cookies,
 * localStorage, Zustand in-memory state) and performs a hard window navigation
 * to /login, flushing Next.js router cache cleanly.
 */
export async function performLogout() {
  // 1. Invalidate Next.js server-side cookies
  try {
    await fetch('/api/auth/logout', { method: 'POST' });
  } catch {
    // Non-blocking
  }

  // 2. Invalidate FastAPI backend session
  try {
    await api.auth.logout();
  } catch {
    // Non-blocking
  }

  // 3. Purge client-side cookies across root and domain
  const pastDate = 'Thu, 01 Jan 1970 00:00:00 GMT';
  document.cookie = `nyuli_access_token=; path=/; expires=${pastDate}; max-age=0; SameSite=Lax`;
  document.cookie = `nyuli_session=; path=/; expires=${pastDate}; max-age=0; SameSite=Lax`;
  document.cookie = `nyuli_access_token=; expires=${pastDate}; max-age=0;`;
  document.cookie = `nyuli_session=; expires=${pastDate}; max-age=0;`;

  // 4. Purge localStorage tokens and persisted store user
  if (typeof window !== 'undefined') {
    localStorage.removeItem('nyuli_access_token');
    try {
      const stored = localStorage.getItem('nyuli-platform-storage');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed?.state) {
          parsed.state.user = emptyUser;
          parsed.state.cart = [];
          localStorage.setItem('nyuli-platform-storage', JSON.stringify(parsed));
        }
      }
    } catch {
      // Non-blocking
    }
  }

  // 5. Reset Zustand memory store
  try {
    usePlatformStore.getState().logout();
  } catch {
    // Non-blocking
  }

  // 6. Hard window redirect to flush Next.js client router cache completely
  window.location.href = '/login';
}
