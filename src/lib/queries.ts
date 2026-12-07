import 'server-only';
import type { QueryResultRow } from 'pg';
import { query } from './db';
import type { Category, Order, OrderItem, Product } from './types';

const PRODUCT_SELECT = `
  SELECT p.*, c.name AS category, c.slug AS category_slug
  FROM products p JOIN categories c ON c.id = p.category_id`;

export const toProduct = (r: QueryResultRow): Product => ({
  id: r.id, categoryId: r.category_id, category: r.category, categorySlug: r.category_slug,
  name: r.name, team: r.team, era: r.era, year: r.year_release, size: r.size, condition: r.condition,
  price: Number(r.price), originalPrice: r.original_price === null ? null : Number(r.original_price),
  stock: r.stock, description: r.description, image: r.image_url, certificateCode: r.certificate_code,
  featured: r.featured, isGrail: r.is_grail, playerTribute: r.player_tribute
});

export interface ProductFilters {
  q?: string; category?: string; era?: string; condition?: string;
  min?: number; max?: number; inStock?: boolean; grail?: boolean;
  sort?: 'newest' | 'price-asc' | 'price-desc' | 'name';
}

const SORTS: Record<string, string> = {
  newest: 'p.created_at DESC, p.name',
  'price-asc': 'p.price ASC, p.name',
  'price-desc': 'p.price DESC, p.name',
  name: 'p.name ASC'
};

/** Search + filter + sort. Every user value goes through $n placeholders (no SQL injection). */
export async function listProducts(f: ProductFilters = {}): Promise<Product[]> {
  const where: string[] = [];
  const params: unknown[] = [];
  const add = (sql: string, v: unknown) => { params.push(v); where.push(sql.replace('?', `$${params.length}`)); };

  if (f.q?.trim()) {
    params.push(`%${f.q.trim().replace(/[\\%_]/g, '\\$&')}%`);
    const n = params.length;
    where.push(`(p.name ILIKE $${n} OR p.team ILIKE $${n} OR p.description ILIKE $${n} OR p.player_tribute ILIKE $${n})`);
  }
  if (f.category && f.category !== 'all') add('c.slug = ?', f.category);
  if (f.era) add('p.era = ?::era_enum', f.era);
  if (f.condition) add('p.condition = ?::jersey_condition', f.condition);
  if (f.min !== undefined && !Number.isNaN(f.min)) add('p.price >= ?', f.min);
  if (f.max !== undefined && !Number.isNaN(f.max)) add('p.price <= ?', f.max);
  if (f.inStock) where.push('p.stock > 0');
  if (f.grail) where.push('p.is_grail');

  const order = SORTS[f.sort ?? 'newest'] ?? SORTS.newest; // whitelist - never interpolate raw input
  const { rows } = await query(`${PRODUCT_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ${order}`, params);
  return rows.map(toProduct);
}

export async function getProduct(id: string): Promise<Product | null> {
  const { rows } = await query(`${PRODUCT_SELECT} WHERE p.id = $1`, [id]);
  return rows[0] ? toProduct(rows[0]) : null;
}

export async function featuredProducts(limit = 4): Promise<Product[]> {
  const { rows } = await query(`${PRODUCT_SELECT} WHERE p.featured AND p.stock > 0 ORDER BY p.price DESC LIMIT $1`, [limit]);
  return rows.map(toProduct);
}

export async function relatedProducts(p: Product, limit = 3): Promise<Product[]> {
  const { rows } = await query(
    `${PRODUCT_SELECT} WHERE p.category_id = $1 AND p.id <> $2 ORDER BY p.stock DESC, p.price DESC LIMIT $3`,
    [p.categoryId, p.id, limit]);
  return rows.map(toProduct);
}

export async function listCategories(): Promise<Category[]> {
  const { rows } = await query(`
    SELECT c.*, COUNT(p.id)::int AS item_count FROM categories c
    LEFT JOIN products p ON p.category_id = c.id GROUP BY c.id ORDER BY c.name`);
  return rows.map(r => ({
    id: r.id, name: r.name, slug: r.slug, description: r.description ?? '',
    highlightEra: r.highlight_era ?? '', itemCount: r.item_count
  }));
}

const toOrder = (r: QueryResultRow, items: QueryResultRow[]): Order => ({
  id: r.id, orderNumber: r.order_number, customerId: r.customer_id, customerName: r.customer_name,
  customerEmail: r.customer_email, customerPhone: r.customer_phone, street: r.street_address,
  city: r.city, country: r.country, postalCode: r.postal_code, shippingMethod: r.shipping_method,
  couponCode: r.coupon_code, subtotal: Number(r.subtotal), shippingFee: Number(r.shipping_fee),
  discount: Number(r.discount), total: Number(r.total), status: r.status, paymentStatus: r.payment_status,
  paymentMethod: r.payment_method, transactionId: r.transaction_id, failureReason: r.failure_reason,
  createdAt: r.created_at,
  items: items.map((i): OrderItem => ({
    productId: i.product_id, productName: i.product_name, team: i.team, image: i.image_url, size: i.size,
    unitPrice: Number(i.unit_price), quantity: i.quantity, totalPrice: Number(i.total_price)
  }))
}) ;

async function attachItems(orders: QueryResultRow[]): Promise<Order[]> {
  if (!orders.length) return [];
  const { rows: items } = await query('SELECT * FROM order_items WHERE order_id = ANY($1::uuid[])', [orders.map(o => o.id)]);
  return orders.map(o => toOrder(o, items.filter(i => i.order_id === o.id)));
}

export async function listOrdersForUser(userId: string) {
  const { rows } = await query('SELECT * FROM orders WHERE customer_id = $1 ORDER BY created_at DESC', [userId]);
  return attachItems(rows);
}

export async function listAllOrders(status?: string) {
  const { rows } = status
    ? await query('SELECT * FROM orders WHERE status = $1::order_status ORDER BY created_at DESC', [status])
    : await query('SELECT * FROM orders ORDER BY created_at DESC');
  return attachItems(rows);
}

/** userId=null means "admin, any order". Otherwise the order must belong to that customer. */
export async function getOrderByNumber(orderNumber: string, userId: string | null): Promise<Order | null> {
  const { rows } = userId
    ? await query('SELECT * FROM orders WHERE order_number = $1 AND customer_id = $2', [orderNumber, userId])
    : await query('SELECT * FROM orders WHERE order_number = $1', [orderNumber]);
  return (await attachItems(rows))[0] ?? null;
}

export async function listPaymentsForOrder(orderId: string) {
  const { rows } = await query('SELECT * FROM payments WHERE order_id = $1 ORDER BY created_at DESC', [orderId]);
  return rows.map(r => ({
    id: r.id as string, amount: Number(r.amount), status: r.status as string, method: r.method as string,
    transactionId: r.transaction_id as string | null, cardLast4: r.card_last4 as string | null,
    failureReason: r.failure_reason as string | null, createdAt: r.created_at as string
  }));
}

export async function adminStats() {
  const { rows } = await query(`
    SELECT
      (SELECT COUNT(*)::int FROM products) AS products,
      (SELECT COUNT(*)::int FROM products WHERE stock = 0) AS sold_out,
      (SELECT COUNT(*)::int FROM categories) AS categories,
      (SELECT COUNT(*)::int FROM users WHERE role = 'CUSTOMER') AS customers,
      (SELECT COUNT(*)::int FROM orders) AS orders,
      (SELECT COUNT(*)::int FROM orders WHERE status IN ('PENDING','PROCESSING')) AS open_orders,
      (SELECT COALESCE(SUM(total),0)::float FROM orders WHERE payment_status = 'PAID' AND status <> 'CANCELLED') AS revenue,
      (SELECT COUNT(*)::int FROM payments WHERE status <> 'SUCCESS') AS failed_payments`);
  return rows[0] as {
    products: number; sold_out: number; categories: number; customers: number;
    orders: number; open_orders: number; revenue: number; failed_payments: number;
  };
}

export async function recentAudit(limit = 15) {
  const { rows } = await query('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT $1', [limit]);
  return rows.map(r => ({ id: r.id as string, action: r.action as string, by: r.performed_by as string, details: r.details as string, at: r.created_at as string }));
}
