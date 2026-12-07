import 'server-only';
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { ZodError, type ZodTypeAny, type z } from 'zod';
import { query } from './db';
import { SESSION_COOKIE, verifySession } from './session';
import { fieldErrors } from './validation';
import type { User } from './types';

export class HttpError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string>) {
    super(message);
  }
}

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });

/** Wraps a Route Handler: converts thrown HttpError/ZodError/DB errors into safe JSON responses. */
export function handler<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.message, fields: err.fields }, err.status);
      if (err instanceof ZodError) return json({ error: 'Please correct the highlighted fields.', fields: fieldErrors(err) }, 422);
      const code = (err as { code?: string }).code;
      if (code === '23505') return json({ error: 'That value already exists (must be unique).' }, 409);
      if (code === '23503') return json({ error: 'This record is still referenced by other data.' }, 409);
      console.error('[API ERROR]', err); // details stay in the server log, never sent to the client
      return json({ error: 'Something went wrong on the server. Please try again.' }, 500);
    }
  };
}

export async function parseBody<S extends ZodTypeAny>(req: Request, schema: S): Promise<z.infer<S>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new HttpError(400, 'Request body must be valid JSON.');
  }
  return schema.parse(body);
}

export async function currentUserOrNull(): Promise<User | null> {
  const jar = await cookies();
  const session = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const { rows } = await query('SELECT id, name, email, role, phone, student_id, created_at FROM users WHERE id=$1', [session.sub]);
  const r = rows[0];
  return r ? { id: r.id, name: r.name, email: r.email, role: r.role, phone: r.phone, studentId: r.student_id, createdAt: r.created_at } : null;
}

export async function requireUser(): Promise<User> {
  const u = await currentUserOrNull();
  if (!u) throw new HttpError(401, 'Please sign in to continue.');
  return u;
}

/** Role check is repeated on EVERY admin endpoint, reading the role from the database (not just the cookie). */
export async function requireAdmin(): Promise<User> {
  const u = await requireUser();
  if (u.role !== 'ADMIN') throw new HttpError(403, 'Administrator access required.');
  return u;
}

// --- tiny in-memory rate limiter (login brute-force protection) ---
const hits = new Map<string, { n: number; reset: number }>();
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.reset < now) { hits.set(key, { n: 1, reset: now + windowMs }); return; }
  h.n += 1;
  if (h.n > max) throw new HttpError(429, 'Too many attempts. Please wait a few minutes and try again.');
}
export function clearRate(key: string) { hits.delete(key); }
