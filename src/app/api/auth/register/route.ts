import bcrypt from 'bcryptjs';
import { cookies } from 'next/headers';
import { query, audit } from '@/lib/db';
import { handler, json, parseBody, HttpError } from '@/lib/http';
import { registerSchema } from '@/lib/validation';
import { CART_COOKIE, SESSION_COOKIE, sessionCookieOptions, signSession } from '@/lib/session';
import { mergeGuestCart } from '@/lib/cart';

export const POST = handler(async (req: Request) => {
  const data = await parseBody(req, registerSchema);
  const hash = await bcrypt.hash(data.password, 12); // salted + slow: passwords are never stored in plain text
  let user;
  try {
    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash, role, phone) VALUES ($1,$2,$3,'CUSTOMER',$4)
       RETURNING id, name, email, role`, [data.name, data.email, hash, data.phone || null]);
    user = rows[0];
  } catch (e) {
    if ((e as { code?: string }).code === '23505')
      throw new HttpError(409, 'An account with that email already exists.', { email: 'Already registered' });
    throw e;
  }
  await audit({ query } as never, 'USER_REGISTER', user.name, `Customer account created (${user.email}).`);
  const jar = await cookies();
  await mergeGuestCart(user.id, jar.get(CART_COOKIE)?.value ?? null);
  jar.delete(CART_COOKIE);
  jar.set(SESSION_COOKIE, await signSession({ sub: user.id, role: user.role, name: user.name }), sessionCookieOptions);
  return json({ user: { id: user.id, name: user.name, role: user.role } }, 201);
});
