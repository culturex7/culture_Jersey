import { cookies } from 'next/headers';
import { handler, json, parseBody, HttpError } from '@/lib/http';
import { addToCart, cartTotals, getCartLines, newCartSessionId, resolveCartOwner, setCartQuantity } from '@/lib/cart';
import { cartAddSchema, cartSetSchema } from '@/lib/validation';
import { CART_COOKIE } from '@/lib/session';

async function summary() {
  const lines = await getCartLines(await resolveCartOwner());
  return { items: lines, ...cartTotals(lines) };
}

export const GET = handler(async () => json(await summary()));

/** Add to cart. Anonymous visitors get an HttpOnly cart cookie; their cart is merged into their account on login. */
export const POST = handler(async (req: Request) => {
  const { productId, quantity } = await parseBody(req, cartAddSchema);
  let owner = await resolveCartOwner();
  if (!owner.userId && !owner.sessionId) {
    const sessionId = newCartSessionId();
    (await cookies()).set(CART_COOKIE, sessionId, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 14, secure: process.env.NODE_ENV === 'production' });
    owner = { userId: null, sessionId };
  }
  const r = await addToCart(owner, productId, quantity);
  if (!r.ok) throw new HttpError(409, r.error);
  return json(await summary(), 201);
});

/** Update quantity (0 = remove). */
export const PATCH = handler(async (req: Request) => {
  const { productId, quantity } = await parseBody(req, cartSetSchema);
  const r = await setCartQuantity(await resolveCartOwner(), productId, quantity);
  if (!r.ok) throw new HttpError(409, r.error);
  return json(await summary());
});

export const DELETE = handler(async (req: Request) => {
  const { productId } = await parseBody(req, cartSetSchema.pick({ productId: true }));
  const r = await setCartQuantity(await resolveCartOwner(), productId, 0);
  if (!r.ok) throw new HttpError(409, r.error);
  return json(await summary());
});
