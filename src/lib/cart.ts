import 'server-only';
import { randomUUID } from 'node:crypto';
import { cookies } from 'next/headers';
import type { PoolClient } from 'pg';
import { query, withTransaction } from './db';
import { CART_COOKIE, SESSION_COOKIE, verifySession } from './session';
import type { CartLine } from './types';

export interface CartOwner { userId: string | null; sessionId: string | null }

/** Who owns the cart: the signed-in customer, otherwise the anonymous browser (cj_cart cookie). */
export async function resolveCartOwner(): Promise<CartOwner> {
  const jar = await cookies();
  const session = await verifySession(jar.get(SESSION_COOKIE)?.value);
  return { userId: session?.sub ?? null, sessionId: jar.get(CART_COOKIE)?.value ?? null };
}

async function findCartId(db: Pick<PoolClient, 'query'>, o: CartOwner): Promise<string | null> {
  if (o.userId) {
    const { rows } = await db.query('SELECT id FROM carts WHERE user_id = $1', [o.userId]);
    return rows[0]?.id ?? null;
  }
  if (o.sessionId) {
    const { rows } = await db.query('SELECT id FROM carts WHERE session_id = $1', [o.sessionId]);
    return rows[0]?.id ?? null;
  }
  return null;
}

async function ensureCartId(db: Pick<PoolClient, 'query'>, o: CartOwner): Promise<string> {
  const existing = await findCartId(db, o);
  if (existing) return existing;
  const { rows } = o.userId
    ? await db.query('INSERT INTO carts (user_id) VALUES ($1) ON CONFLICT (user_id) DO UPDATE SET updated_at = NOW() RETURNING id', [o.userId])
    : await db.query('INSERT INTO carts (session_id) VALUES ($1) ON CONFLICT (session_id) DO UPDATE SET updated_at = NOW() RETURNING id', [o.sessionId]);
  return rows[0].id;
}

export async function getCartLines(o: CartOwner): Promise<CartLine[]> {
  const cartId = await findCartId({ query } as never, o);
  if (!cartId) return [];
  const { rows } = await query(`
    SELECT ci.quantity, p.id, p.name, p.team, p.image_url, p.size, p.price, p.stock
    FROM cart_items ci JOIN products p ON p.id = ci.product_id
    WHERE ci.cart_id = $1 ORDER BY ci.created_at`, [cartId]);
  return rows.map(r => {
    const quantity = Math.min(r.quantity, Math.max(r.stock, 0));
    return {
      productId: r.id, name: r.name, team: r.team, image: r.image_url, size: r.size,
      price: Number(r.price), stock: r.stock, quantity: r.stock === 0 ? r.quantity : quantity,
      lineTotal: Number(r.price) * r.quantity
    };
  });
}

export const cartTotals = (lines: CartLine[]) => ({
  count: lines.reduce((n, l) => n + l.quantity, 0),
  subtotal: Math.round(lines.reduce((s, l) => s + l.price * l.quantity, 0) * 100) / 100
});

/** Add (or increase) an item; quantity is capped by live stock. Returns a message on failure. */
export async function addToCart(o: CartOwner, productId: string, qty: number) {
  return withTransaction(async db => {
    const { rows: p } = await db.query('SELECT stock, name FROM products WHERE id = $1', [productId]);
    if (!p[0]) return { ok: false as const, error: 'Product not found.' };
    if (p[0].stock <= 0) return { ok: false as const, error: `${p[0].name} is sold out.` };
    const cartId = await ensureCartId(db, o);
    const { rows: cur } = await db.query('SELECT quantity FROM cart_items WHERE cart_id=$1 AND product_id=$2', [cartId, productId]);
    const next = (cur[0]?.quantity ?? 0) + qty;
    if (next > p[0].stock) return { ok: false as const, error: `Only ${p[0].stock} in stock for ${p[0].name}.` };
    await db.query(`
      INSERT INTO cart_items (cart_id, product_id, quantity) VALUES ($1,$2,$3)
      ON CONFLICT (cart_id, product_id) DO UPDATE SET quantity = EXCLUDED.quantity`, [cartId, productId, next]);
    await db.query('UPDATE carts SET updated_at = NOW() WHERE id = $1', [cartId]);
    return { ok: true as const };
  });
}

/** Set an exact quantity (0 removes the line). */
export async function setCartQuantity(o: CartOwner, productId: string, qty: number) {
  return withTransaction(async db => {
    const cartId = await findCartId(db, o);
    if (!cartId) return { ok: false as const, error: 'Your cart is empty.' };
    if (qty === 0) {
      await db.query('DELETE FROM cart_items WHERE cart_id=$1 AND product_id=$2', [cartId, productId]);
      return { ok: true as const };
    }
    const { rows: p } = await db.query('SELECT stock, name FROM products WHERE id = $1', [productId]);
    if (!p[0]) return { ok: false as const, error: 'Product not found.' };
    if (qty > p[0].stock) return { ok: false as const, error: `Only ${p[0].stock} in stock for ${p[0].name}.` };
    await db.query('UPDATE cart_items SET quantity=$3 WHERE cart_id=$1 AND product_id=$2', [cartId, productId, qty]);
    return { ok: true as const };
  });
}

export async function clearCart(db: Pick<PoolClient, 'query'>, userId: string) {
  await db.query('DELETE FROM cart_items WHERE cart_id IN (SELECT id FROM carts WHERE user_id = $1)', [userId]);
}

/** On login/register: fold the anonymous cart into the customer's saved cart. */
export async function mergeGuestCart(userId: string, sessionId: string | null) {
  if (!sessionId) return;
  await withTransaction(async db => {
    const { rows: guest } = await db.query('SELECT id FROM carts WHERE session_id = $1', [sessionId]);
    if (!guest[0]) return;
    const userCartId = await ensureCartId(db, { userId, sessionId: null });
    const { rows: items } = await db.query(
      'SELECT ci.product_id, ci.quantity, p.stock FROM cart_items ci JOIN products p ON p.id=ci.product_id WHERE ci.cart_id=$1',
      [guest[0].id]);
    for (const it of items) {
      await db.query(`
        INSERT INTO cart_items (cart_id, product_id, quantity) VALUES ($1,$2,LEAST($3, GREATEST($4,1)))
        ON CONFLICT (cart_id, product_id) DO UPDATE
        SET quantity = LEAST(cart_items.quantity + EXCLUDED.quantity, GREATEST($4,1))`,
        [userCartId, it.product_id, it.quantity, it.stock]);
    }
    await db.query('DELETE FROM carts WHERE id = $1', [guest[0].id]);
  });
}

export const newCartSessionId = () => randomUUID();
