'use client';

import { api } from './api';
import { usePlatformStore } from './store';
import { emptyUser } from '@/types';

export const SESSION_EXPIRED_EVENT = 'nyuli:session-expired';

interface JwtPayload {
  sub?: string;
  exp?: number;
  role?: string;
}

export function decodeJwtPayload(token: string): JwtPayload | null {
  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload) as JwtPayload;
  } catch {
    return null;
  }
}

export function getClientAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  const fromStorage = localStorage.getItem('nyuli_access_token');
  if (fromStorage) return fromStorage;
  const fromCookie = document.cookie
    .split('; ')
    .find((row) => row.startsWith('nyuli_access_token='))
    ?.split('=')[1];
  return fromCookie || null;
}

export function isJwtExpired(token: string, skewSeconds = 5): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload || !payload.sub) return true;
  if (!payload.exp) return false;
  return payload.exp * 1000 <= Date.now() + skewSeconds * 1000;
}

export function hasValidClientSession(): boolean {
  const token = getClientAccessToken();
  if (!token) return false;
  return !isJwtExpired(token);
}

export function emitSessionExpired(reason?: string) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(SESSION_EXPIRED_EVENT, {
      detail: {
        reason:
          reason ||
          'For your account security, your session has expired. Please sign in again to continue.',
      },
    })
  );
}

/**
 * Stores the client session token cookie with Secure flag automatically enabled over HTTPS.
 * Omit maxAgeSeconds (or pass null) for a browser-session cookie when "Remember me" is unchecked.
 */
export function setClientSessionCookies(
  accessToken: string | undefined,
  _role?: string,
  maxAgeSeconds?: number | null
) {
  if (typeof window === 'undefined') return;
  const secureFlag = window.location.protocol === 'https:' ? '; Secure' : '';
  const maxAgePart =
    typeof maxAgeSeconds === 'number' && maxAgeSeconds > 0
      ? `; max-age=${maxAgeSeconds}`
      : '';
  if (accessToken) {
    localStorage.setItem('nyuli_access_token', accessToken);
    document.cookie = `nyuli_access_token=${accessToken}; path=/${maxAgePart}; SameSite=Lax${secureFlag}`;
  }
}

/**
 * Clears all client-side authentication cookies, localStorage tokens, and Zustand user state.
 */
export function clearLocalAuthState() {
  if (typeof window === 'undefined') return;

  const pastDate = 'Thu, 01 Jan 1970 00:00:00 GMT';
  const secureFlag = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `nyuli_access_token=; path=/; expires=${pastDate}; max-age=0; SameSite=Lax${secureFlag}`;
  document.cookie = `nyuli_session=; path=/; expires=${pastDate}; max-age=0; SameSite=Lax${secureFlag}`;
  document.cookie = `nyuli_access_token=; path=/; expires=${pastDate}; max-age=0; SameSite=Lax`;
  document.cookie = `nyuli_session=; path=/; expires=${pastDate}; max-age=0; SameSite=Lax`;
  document.cookie = `nyuli_access_token=; expires=${pastDate}; max-age=0;`;
  document.cookie = `nyuli_session=; expires=${pastDate}; max-age=0;`;

  localStorage.removeItem('nyuli_access_token');
  try {
    const stored = localStorage.getItem('nyuli-platform-storage');
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed?.state) {
        parsed.state.user = emptyUser;
        parsed.state.cart = [];
        parsed.state.orders = [];
        parsed.state.buyers = [];
        parsed.state.documents = [];
        parsed.state.notifications = [];
        parsed.state.adminActivity = [];
        localStorage.setItem('nyuli-platform-storage', JSON.stringify(parsed));
      }
    }
  } catch {
    // Non-blocking
  }

  try {
    usePlatformStore.getState().logout();
  } catch {
    // Non-blocking
  }
}

/**
 * Completely purges all session traces (server cookies, client cookies,
 * localStorage, Zustand in-memory state) and performs a hard window navigation
 * to redirectTarget (default /login), flushing Next.js router cache cleanly.
 */
export async function performLogout(redirectTarget = '/login') {
  try {
    await fetch('/api/auth/logout', { method: 'POST' });
  } catch {
    // Non-blocking
  }

  try {
    await api.auth.logout();
  } catch {
    // Non-blocking
  }

  clearLocalAuthState();

  if (typeof window !== 'undefined') {
    window.location.href = redirectTarget;
  }
}
