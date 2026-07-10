import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { decrypt, SESSION_COOKIE } from '@/lib/session';

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const isAdminRoute = pathname.startsWith('/admin');
  const isLoginRoute = pathname === '/admin/login';

  // Optimistic auth check; each admin page re-verifies the session itself
  if (isAdminRoute) {
    const session = await decrypt(request.cookies.get(SESSION_COOKIE)?.value);

    if (!isLoginRoute && !session) {
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }

    if (isLoginRoute && session) {
      return NextResponse.redirect(new URL('/admin/dashboard', request.url));
    }
  }

  const requestHeaders = new Headers(request.headers);

  // Save the current URL pathname into a custom header
  requestHeaders.set('x-pathname', pathname);

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  // Match all operational application routes, skipping static files/APIs
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api).*)'],
};
