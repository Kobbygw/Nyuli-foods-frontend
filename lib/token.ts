'use client';

const ACCESS_TOKEN_COOKIE = 'nyuli_access_token=';

/**
 * Canonical client-side access token reader shared by API bridge, Auth utilities,
 * and Zustand store sync. Safely preserves '=' characters inside cookie values.
 */
export function readCookieAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(ACCESS_TOKEN_COOKIE));
  if (!match) return null;
  const val = match.slice(ACCESS_TOKEN_COOKIE.length).trim();
  return val || null;
}

export function getBrowserAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  const fromCookie = readCookieAccessToken();
  if (fromCookie) return fromCookie;
  try {
    const fromSession = sessionStorage.getItem('nyuli_access_token');
    if (fromSession) return fromSession;
  } catch {
    // Non-blocking in restricted storage contexts
  }
  try {
    return localStorage.getItem('nyuli_access_token') || null;
  } catch {
    return null;
  }
}
