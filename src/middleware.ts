import { NextResponse, type NextRequest } from 'next/server';
import { CSRF_COOKIE, SESSION_COOKIE, verifySession } from '@/lib/session';

/**
 * Runs before every matched request:
 *  1. Route protection  - /admin (ADMIN only), /account and /checkout (signed-in customers)
 *  2. CSRF protection   - every state-changing /api request must carry an X-CSRF-Token header that matches the
 *                         cj_csrf cookie (double-submit pattern) AND come from the same origin.
 *  3. Issues the CSRF cookie to every visitor.
 */
const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

function timingSafeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isApi = pathname.startsWith('/api/');
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);

  // ---- 2. CSRF check for mutating API calls ----
  if (isApi && !SAFE.has(req.method)) {
    const origin = req.headers.get('origin');
    const host = req.headers.get('host');
    const cookieToken = req.cookies.get(CSRF_COOKIE)?.value ?? '';
    const headerToken = req.headers.get('x-csrf-token') ?? '';
    const sameOrigin = !origin || (host !== null && new URL(origin).host === host);
    if (!sameOrigin || !cookieToken || !timingSafeEqual(cookieToken, headerToken)) {
      return NextResponse.json({ error: 'Security check failed (CSRF). Refresh the page and try again.' }, { status: 403 });
    }
  }

  // ---- 1. Route protection ----
  const needsAdmin = pathname.startsWith('/admin') || pathname.startsWith('/api/admin');
  const needsLogin = pathname.startsWith('/account') || pathname.startsWith('/checkout') || pathname.startsWith('/order');
  if (needsAdmin || needsLogin) {
    if (!session) {
      if (isApi) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 });
      const url = req.nextUrl.clone();
      url.pathname = '/login';
      url.search = `?next=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(url);
    }
    if (needsAdmin && session.role !== 'ADMIN') {
      if (isApi) return NextResponse.json({ error: 'Administrator access required.' }, { status: 403 });
      const url = req.nextUrl.clone();
      url.pathname = '/';
      url.search = '?denied=admin';
      return NextResponse.redirect(url);
    }
  }

  // ---- 3. Make sure the visitor has a CSRF token ----
  const res = NextResponse.next();
  if (!req.cookies.get(CSRF_COOKIE)) {
    const token = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
    res.cookies.set(CSRF_COOKIE, token, { httpOnly: false, sameSite: 'strict', path: '/', secure: process.env.NODE_ENV === 'production' });
  }
  return res;
}

export const config = { matcher: ['/((?!_next/static|_next/image|images/|favicon.ico).*)'] };
