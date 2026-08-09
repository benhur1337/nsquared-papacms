import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import { routing } from '@/i18n/routing';
import { decrypt, SESSION_COOKIE } from '@/lib/session';

const handleI18nRouting = createMiddleware(routing);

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

    // Admin URLs intentionally stay outside the locale-prefixed public site.
    return NextResponse.next();
  }

  return handleI18nRouting(request);
}

export const config = {
  // Match public pages and admin auth, but skip APIs, internals, and files.
  matcher: ['/((?!api|trpc|_next|_vercel|.*\\..*).*)'],
};
