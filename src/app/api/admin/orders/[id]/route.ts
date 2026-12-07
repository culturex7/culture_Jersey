import { audit, withTransaction } from '@/lib/db';
import { handler, json, parseBody, requireAdmin, HttpError } from '@/lib/http';
import { isId, orderStatusSchema } from '@/lib/validation';

// Allowed forward moves of the fulfilment workflow.
const NEXT: Record<string, string[]> = {
  PENDING: ['PROCESSING', 'CANCELLED'],
  PROCESSING: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: []
};

export const PATCH = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  if (!isId(id)) throw new HttpError(404, 'Order not found.');
  const { status } = await parseBody(req, orderStatusSchema);

  await withTransaction(async db => {
    const { rows } = await db.query('SELECT id, order_number, status, payment_status FROM orders WHERE id=$1 FOR UPDATE', [id]);
    const o = rows[0];
    if (!o) throw new HttpError(404, 'Order not found.');
    if (!NEXT[o.status].includes(status))
      throw new HttpError(409, `Cannot move an order from ${o.status} to ${status}.`);
    if (status === 'PROCESSING' && o.payment_status !== 'PAID')
      throw new HttpError(409, 'Payment has not been received for this order.');

    // Cancelling a paid order returns its items to stock (refund is simulated).
    if (status === 'CANCELLED' && o.payment_status === 'PAID') {
      await db.query(
        `UPDATE products p SET stock = p.stock + oi.quantity, updated_at = NOW()
         FROM order_items oi WHERE oi.order_id = $1 AND oi.product_id = p.id`, [id]);
    }
    await db.query('UPDATE orders SET status=$2, updated_at=NOW() WHERE id=$1', [id, status]);
    await audit(db, 'ORDER_STATUS_UPDATE', admin.name, `Order ${o.order_number}: ${o.status} -> ${status}.`);
  });
  return json({ ok: true });
});
