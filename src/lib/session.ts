// Edge-safe session helpers (no database access) - used by middleware AND server code.
import { SignJWT, jwtVerify } from 'jose';

export const SESSION_COOKIE = 'cj_session';
export const CSRF_COOKIE = 'cj_csrf';
export const CART_COOKIE = 'cj_cart';
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export interface SessionPayload {
  sub: string;
  role: 'ADMIN' | 'CUSTOMER';
  name: string;
}

function secretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET must be set (>= 32 characters). See .env.example');
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ role: payload.role, name: payload.name })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secretKey());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] });
    if (!payload.sub || (payload.role !== 'ADMIN' && payload.role !== 'CUSTOMER')) return null;
    return { sub: payload.sub, role: payload.role, name: String(payload.name ?? '') };
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: SESSION_MAX_AGE
};
