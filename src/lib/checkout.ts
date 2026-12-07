import 'server-only';
import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import { audit, withTransaction } from './db';
import { clearCart } from './cart';
import { HttpError } from './http';
import { computeTotals, isValidCoupon, type ShippingMethod } from './pricing';
import { simulatePayment, type PaymentInput } from './payment';
import type { User } from './types';

export interface CheckoutInput {
  customerName: string; customerEmail: string; customerPhone: string;
  street: string; city: string; country: string; postalCode: string;
  shippingMethod: ShippingMethod; couponCode?: string; payment: PaymentInput;
}

export interface CheckoutOutcome {
  ok: boolean; orderNumber: string; status: string; paymentStatus: string; reason: string | null;
}

const sandbox = () => process.env.PAYMENT_SANDBOX === 'true' && process.env.NODE_ENV !== 'production';

interface LockedLine { product_id: string; name: string; team: string; image_url: string; size: string; price: string; stock: number; quantity: number }

/** Shared by first attempt and retry: runs the simulated gateway, logs the payment, updates order + stock. */
async function settlePayment(
  db: PoolClient, user: User,
  order: { id: string; order_number: string; total: number },
  lines: Array<{ product_id: string; quantity: number }>,
  payment: PaymentInput
): Promise<CheckoutOutcome> {
  const result = simulatePayment(payment, sandbox());

  await db.query(
    `INSERT INTO payments (order_id, amount, status, method, transaction_id, card_last4, failure_reason)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [order.id, order.total, result.status, result.methodLabel, result.transactionId, result.last4, result.reason]);

  if (result.status === 'SUCCESS') {
    for (const l of lines) {
      // Guarded decrement: the WHERE clause makes overselling impossible even under concurrency.
      const r = await db.query('UPDATE products SET stock = stock - $1, updated_at = NOW() WHERE id = $2 AND stock >= $1', [l.quantity, l.product_id]);
      if (r.rowCount === 0) throw new HttpError(409, 'An item sold out while you were paying. You have not been charged.');
    }
    await db.query(
      `UPDATE orders SET status='PROCESSING', payment_status='PAID', transaction_id=$2, payment_method=$3,
              failure_reason=NULL, updated_at=NOW() WHERE id=$1`,
      [order.id, result.transactionId, result.methodLabel]);
    await clearCart(db, user.id);
    await audit(db, 'ORDER_PAID', user.name, `Order ${order.order_number} paid (${result.methodLabel}).`);
    return { ok: true, orderNumber: order.order_number, status: 'PROCESSING', paymentStatus: 'PAID', reason: null };
  }

  await db.query(
    `UPDATE orders SET payment_status='FAILED', payment_method=$2, failure_reason=$3, updated_at=NOW() WHERE id=$1`,
    [order.id, result.methodLabel, result.reason]);
  await audit(db, 'PAYMENT_FAILED', user.name, `Order ${order.order_number} payment failed: ${result.reason}`);
  return { ok: false, orderNumber: order.order_number, status: 'PENDING', paymentStatus: 'FAILED', reason: result.reason };
}

/** Builds the order from the SERVER-SIDE cart (never trusts client prices) and attempts payment. */
export async function placeOrder(user: User, input: CheckoutInput): Promise<CheckoutOutcome> {
  return withTransaction(async db => {
    const { rows } = await db.query<LockedLine>(`
      SELECT ci.quantity, p.id AS product_id, p.name, p.team, p.image_url, p.size, p.price, p.stock
      FROM carts c JOIN cart_items ci ON ci.cart_id = c.id JOIN products p ON p.id = ci.product_id
      WHERE c.user_id = $1 ORDER BY p.id FOR UPDATE OF p`, [user.id]);

    if (rows.length === 0) throw new HttpError(400, 'Your cart is empty.');
    for (const l of rows) {
      if (l.stock < l.quantity)
        throw new HttpError(409, l.stock === 0 ? `${l.name} has just sold out. Please remove it from your cart.` : `Only ${l.stock} of ${l.name} left. Please adjust your cart.`);
    }
    if (input.couponCode && !isValidCoupon(input.couponCode))
      throw new HttpError(422, 'Invalid coupon code.', { couponCode: 'Try CUT2026 or VINTAGE10' });

    const subtotal = rows.reduce((s, l) => s + Number(l.price) * l.quantity, 0);
    const t = computeTotals(subtotal, input.shippingMethod, input.couponCode);
    const orderNumber = `CVJ-${new Date().getFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`;

    const { rows: o } = await db.query(
      `INSERT INTO orders (order_number, customer_id, customer_name, customer_email, customer_phone,
         street_address, city, country, postal_code, shipping_method, coupon_code,
         subtotal, shipping_fee, discount, total, status, payment_status, payment_method)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'PENDING','PENDING',$16)
       RETURNING id, order_number, total`,
      [orderNumber, user.id, input.customerName, input.customerEmail, input.customerPhone, input.street, input.city,
       input.country, input.postalCode, input.shippingMethod, input.couponCode ? input.couponCode.toUpperCase() : null,
       t.subtotal, t.shippingFee, t.discount, t.total, input.payment.paymentMethod]);

    for (const l of rows) {
      await db.query(
        `INSERT INTO order_items (order_id, product_id, product_name, team, image_url, size, unit_price, quantity, total_price)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [o[0].id, l.product_id, l.name, l.team, l.image_url, l.size, l.price, l.quantity, Number(l.price) * l.quantity]);
    }
    await audit(db, 'ORDER_CREATED', user.name, `Created order ${orderNumber} (${rows.length} line items).`);
    return settlePayment(db, user, { id: o[0].id, order_number: o[0].order_number, total: Number(o[0].total) },
      rows.map(r => ({ product_id: r.product_id, quantity: r.quantity })), input.payment);
  });
}

/** Retry payment for an order whose earlier attempt failed. */
export async function retryPayment(user: User, orderNumber: string, payment: PaymentInput): Promise<CheckoutOutcome> {
  return withTransaction(async db => {
    const { rows: o } = await db.query(
      `SELECT id, order_number, total, status, payment_status FROM orders
       WHERE order_number = $1 AND customer_id = $2 FOR UPDATE`, [orderNumber, user.id]);
    if (!o[0]) throw new HttpError(404, 'Order not found.');
    if (o[0].status !== 'PENDING' || o[0].payment_status === 'PAID')
      throw new HttpError(409, 'This order does not need payment.');

    const { rows: items } = await db.query(
      'SELECT product_id, quantity, product_name FROM order_items WHERE order_id = $1 ORDER BY product_id', [o[0].id]);
    // Lock the live product rows (sorted by id to avoid deadlocks) and re-check stock before charging again.
    const ids = items.map(i => i.product_id).filter(Boolean);
    const { rows: locked } = await db.query(
      'SELECT id, stock FROM products WHERE id = ANY($1::uuid[]) ORDER BY id FOR UPDATE', [ids]);
    const stockById = new Map(locked.map(r => [r.id as string, r.stock as number]));
    for (const i of items) {
      const stock = i.product_id ? stockById.get(i.product_id) : undefined;
      if (stock === undefined || stock < i.quantity)
        throw new HttpError(409, `${i.product_name} is no longer available in the requested quantity.`);
    }
    return settlePayment(db, user,
      { id: o[0].id, order_number: o[0].order_number, total: Number(o[0].total) },
      items.map(i => ({ product_id: i.product_id, quantity: i.quantity })), payment);
  });
}
