import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

function parseJwtPayload(token: string) {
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
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const token = request.cookies.get('nyuli_access_token')?.value;

  let isAuthenticated = false;
  let hadExpiredToken = false;
  let userRole: string | null = null;

  if (token) {
    const payload = parseJwtPayload(token);
    if (payload && payload.sub) {
      const isExpired = payload.exp && payload.exp * 1000 < Date.now();
      if (!isExpired) {
        isAuthenticated = true;
        // Derive role strictly from JWT claim; default to 'buyer' (never escalate via unsigned cookie)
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
      if (redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')) {
        if (!(userRole === 'buyer' && redirectParam.startsWith('/admin'))) {
          return NextResponse.redirect(new URL(redirectParam, request.url));
        }
      }
      const destination = userRole === 'admin' ? '/admin/dashboard' : '/portal/dashboard';
      return NextResponse.redirect(new URL(destination, request.url));
    }
  }

  // Protect /admin routes (strictly restricted to Admin role)
  if (pathname.startsWith('/admin')) {
    if (!isAuthenticated) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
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

  // Protect /portal routes (accessible to verified buyers and admins)
  if (pathname.startsWith('/portal')) {
    if (!isAuthenticated) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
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
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/portal/:path*', '/login', '/register'],
};
