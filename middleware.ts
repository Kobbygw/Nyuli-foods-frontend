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
  const devSession = request.cookies.get('nyuli_session')?.value;

  let isAuthenticated = false;
  let userRole: string | null = null;

  if (token) {
    const payload = parseJwtPayload(token);
    if (payload) {
      const isExpired = payload.exp && payload.exp * 1000 < Date.now();
      if (!isExpired) {
        isAuthenticated = true;
        userRole = payload.role || devSession || 'buyer';
      }
    }
  }

  // Fallback to dev session cookie for offline/local development
  if (!isAuthenticated && devSession) {
    isAuthenticated = true;
    userRole = devSession;
  }

  // If already authenticated and visiting auth pages (/login, /register), redirect to active dashboard
  if (pathname === '/login' || pathname === '/register') {
    if (isAuthenticated) {
      const redirectParam = request.nextUrl.searchParams.get('redirect');
      if (redirectParam && redirectParam.startsWith('/')) {
        return NextResponse.redirect(new URL(redirectParam, request.url));
      }
      const destination = userRole === 'admin' ? '/admin/dashboard' : '/portal/dashboard';
      return NextResponse.redirect(new URL(destination, request.url));
    }
  }

  // Protect /admin routes (restricted to Admin role)
  if (pathname.startsWith('/admin')) {
    if (!isAuthenticated) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (userRole === 'buyer') {
      return NextResponse.redirect(new URL('/portal/dashboard', request.url));
    }
  }

  // Protect /portal routes (accessible to verified buyers and admins)
  if (pathname.startsWith('/portal')) {
    if (!isAuthenticated) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/portal/:path*', '/login', '/register'],
};
