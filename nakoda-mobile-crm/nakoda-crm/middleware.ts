import { NextRequest, NextResponse } from 'next/server';
import { verifyToken } from './lib/auth';

// Routes that require authentication
const PROTECTED_PATHS = ['/admin', '/sales'];
const PUBLIC_PATHS = ['/login', '/api/webhook', '/api/auth'];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow public paths
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  // Allow static files and Next.js internals
  if (pathname.startsWith('/_next') || pathname.startsWith('/favicon') || pathname.startsWith('/catalogs')) {
    return NextResponse.next();
  }

  // Allow all API routes (they handle their own auth)
  if (pathname.startsWith('/api/')) {
    return NextResponse.next();
  }

  // For protected paths, check cookie token
  if (PROTECTED_PATHS.some((p) => pathname.startsWith(p))) {
    const token = req.cookies.get('nakoda_token')?.value;

    if (!token) {
      return NextResponse.redirect(new URL('/login', req.url));
    }

    const payload = verifyToken(token);
    if (!payload) {
      const response = NextResponse.redirect(new URL('/login', req.url));
      response.cookies.delete('nakoda_token');
      return response;
    }

    // Role-based route guard
    if (pathname.startsWith('/admin') && payload.role !== 'admin') {
      return NextResponse.redirect(new URL(`/sales/${payload.role}`, req.url));
    }

    if (pathname.startsWith('/sales/sales_1') && payload.role !== 'sales_1' && payload.role !== 'admin') {
      return NextResponse.redirect(new URL(`/sales/${payload.role}`, req.url));
    }
    if (pathname.startsWith('/sales/sales_2') && payload.role !== 'sales_2' && payload.role !== 'admin') {
      return NextResponse.redirect(new URL(`/sales/${payload.role}`, req.url));
    }
    if (pathname.startsWith('/sales/sales_3') && payload.role !== 'sales_3' && payload.role !== 'admin') {
      return NextResponse.redirect(new URL(`/sales/${payload.role}`, req.url));
    }

    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
