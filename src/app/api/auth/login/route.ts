import bcrypt from 'bcryptjs';
import { cookies, headers } from 'next/headers';
import { query, audit } from '@/lib/db';
import { clearRate, handler, json, parseBody, rateLimit, HttpError } from '@/lib/http';
import { loginSchema } from '@/lib/validation';
import { CART_COOKIE, SESSION_COOKIE, sessionCookieOptions, signSession } from '@/lib/session';
import { mergeGuestCart } from '@/lib/cart';

// Unknown emails still pay the bcrypt cost, so response time does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

export const POST = handler(async (req: Request) => {
  const { email, password } = await parseBody(req, loginSchema);
  const ip = (await headers()).get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
  const key = `login:${ip}:${email}`;
  rateLimit(key, 8, 15 * 60 * 1000); // brute-force protection: 8 tries / 15 minutes

  const { rows } = await query('SELECT id, name, email, role, password_hash FROM users WHERE lower(email) = $1', [email]);
  const user = rows[0];
  const valid = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !valid) throw new HttpError(401, 'Email or password is incorrect.');

  clearRate(key);
  const jar = await cookies();
  await mergeGuestCart(user.id, jar.get(CART_COOKIE)?.value ?? null);
  jar.delete(CART_COOKIE);
  jar.set(SESSION_COOKIE, await signSession({ sub: user.id, role: user.role, name: user.name }), sessionCookieOptions);
  await audit({ query } as never, 'USER_LOGIN', user.name, 'Signed in.');
  return json({ user: { id: user.id, name: user.name, role: user.role } });
});
