import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { query } from './db';
import { SESSION_COOKIE, verifySession } from './session';
import type { User } from './types';

/** Returns the signed-in user (re-validated against the database) or null. */
export async function getCurrentUser(): Promise<User | null> {
  const jar = await cookies();
  const session = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const { rows } = await query(
    'SELECT id, name, email, role, phone, student_id, created_at FROM users WHERE id = $1',
    [session.sub]
  );
  const r = rows[0];
  if (!r) return null;
  return { id: r.id, name: r.name, email: r.email, role: r.role, phone: r.phone, studentId: r.student_id, createdAt: r.created_at };
}

/** For server components/pages: redirect to /login when not signed in. */
export async function requireUserPage(next = '/'): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

/** For admin pages: non-admins are sent away even if middleware was bypassed (defence in depth). */
export async function requireAdminPage(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin');
  if (user.role !== 'ADMIN') redirect('/?denied=admin');
  return user;
}
