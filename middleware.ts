import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

interface JwtPayload {
  sub?: string;
  exp?: number;
  role?: string;
}

function base64UrlToUint8Array(base64Url: string): Uint8Array {
  const padded = base64Url
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(base64Url.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function parseJwtPayload(token: string): JwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3 || !parts[1]) return null;
    const bytes = base64UrlToUint8Array(parts[1]);
    const jsonPayload = new TextDecoder().decode(bytes);
    return JSON.parse(jsonPayload) as JwtPayload;
  } catch {
    return null;
  }
}

async function verifyJwtSignatureHs256(token: string, secret: string): Promise<boolean> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const [headerB64, payloadB64, sigB64] = parts;
    const headerJson = JSON.parse(new TextDecoder().decode(base64UrlToUint8Array(headerB64)));
    if (headerJson?.alg !== 'HS256') return false;

    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const data = encoder.encode(`${headerB64}.${payloadB64}`);
    const signature = base64UrlToUint8Array(sigB64);
    return await crypto.subtle.verify(
      'HMAC',
      key,
      signature as unknown as BufferSource,
      data as unknown as BufferSource
    );
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const token = request.cookies.get('nyuli_access_token')?.value;
  const edgeJwtSecret = (process.env.JWT_SECRET_KEY || process.env.SECRET_KEY || '').trim();

  let isAuthenticated = false;
  let hadExpiredToken = false;
  let userRole: string | null = null;

  if (token) {
    const payload = parseJwtPayload(token);
    if (!edgeJwtSecret && process.env.NODE_ENV === 'production') {
      console.error(
        '[NYULI-MIDDLEWARE] CRITICAL: JWT_SECRET_KEY is not configured in production. ' +
          'Edge middleware is failing closed and rejecting session cookies until JWT_SECRET_KEY is set.'
      );
    }
    const sigValid = edgeJwtSecret
      ? await verifyJwtSignatureHs256(token, edgeJwtSecret)
      : process.env.NODE_ENV !== 'production';

    if (payload && payload.sub && sigValid) {
      const isExpired =
        typeof payload.exp !== 'number' || payload.exp * 1000 < Date.now();
      if (!isExpired) {
        isAuthenticated = true;
        // Derive role strictly from verified JWT claim; default to 'buyer'
        userRole = payload.role === 'admin' ? 'admin' : 'buyer';
      } else {
        hadExpiredToken = true;
      }
    } else {
      hadExpiredToken = true;
    }
  }

  // If already authenticated and visiting auth pages (/login, /register), redirect to active dashboard
  if (pathname === '/login' || pathname === '/register') {
    if (isAuthenticated) {
      const redirectParam = request.nextUrl.searchParams.get('redirect');
      if (
        redirectParam &&
        redirectParam.startsWith('/') &&
        !redirectParam.startsWith('//') &&
        !redirectParam.includes('\\')
      ) {
        try {
          const parsedTarget = new URL(redirectParam, request.url);
          if (
            parsedTarget.origin === new URL(request.url).origin &&
            !(userRole === 'buyer' && parsedTarget.pathname.startsWith('/admin')) &&
            !(userRole === 'admin' && parsedTarget.pathname.startsWith('/portal'))
          ) {
            return NextResponse.redirect(parsedTarget);
          }
        } catch {
          // Ignore malformed redirect targets
        }
      }
      const destination = userRole === 'admin' ? '/admin/dashboard' : '/portal/dashboard';
      return NextResponse.redirect(new URL(destination, request.url));
    }
  }

  const fullTarget = request.nextUrl.search ? `${pathname}${request.nextUrl.search}` : pathname;

  // Protect /admin routes (strictly restricted to Admin role)
  if (pathname.startsWith('/admin')) {
    if (!isAuthenticated) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', fullTarget);
      if (hadExpiredToken) {
        loginUrl.searchParams.set('reason', 'session_expired');
      }
      const res = NextResponse.redirect(loginUrl);
      if (hadExpiredToken) {
        res.cookies.delete('nyuli_access_token');
        res.cookies.delete('nyuli_session');
      }
      return res;
    }
    if (userRole !== 'admin') {
      return NextResponse.redirect(new URL('/portal/dashboard', request.url));
    }
  }

  // Protect /portal routes (strictly restricted to Buyer role; Admins belong in /admin)
  if (pathname.startsWith('/portal')) {
    if (!isAuthenticated) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', fullTarget);
      if (hadExpiredToken) {
        loginUrl.searchParams.set('reason', 'session_expired');
      }
      const res = NextResponse.redirect(loginUrl);
      if (hadExpiredToken) {
        res.cookies.delete('nyuli_access_token');
        res.cookies.delete('nyuli_session');
      }
      return res;
    }
    if (userRole === 'admin') {
      return NextResponse.redirect(new URL('/admin/dashboard', request.url));
    }
  }

  const res = NextResponse.next();
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return res;
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/portal/:path*',
    '/login',
    '/register',
    '/forgot-password',
    '/reset-password',
    '/verify-email',
    '/invite/:path*',
    '/pending-approval',
  ],
};
