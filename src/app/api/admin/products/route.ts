import { randomUUID } from 'node:crypto';
import { audit, query } from '@/lib/db';
import { handler, json, parseBody, requireAdmin, HttpError } from '@/lib/http';
import { productSchema } from '@/lib/validation';

export const POST = handler(async (req: Request) => {
  const admin = await requireAdmin();
  const p = await parseBody(req, productSchema);
  const cat = await query('SELECT 1 FROM categories WHERE id = $1', [p.categoryId]);
  if (!cat.rowCount) throw new HttpError(422, 'Choose a valid category.', { categoryId: 'Unknown category' });
  const cert = `CVJ-CERT-${p.year}-${randomUUID().slice(0, 6).toUpperCase()}`;
  const { rows } = await query(
    `INSERT INTO products (category_id, name, team, era, year_release, size, condition, price, original_price, stock,
        description, image_url, certificate_code, featured, is_grail, player_tribute)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING id`,
    [p.categoryId, p.name, p.team, p.era, p.year, p.size, p.condition, p.price, p.originalPrice, p.stock,
     p.description, p.image, cert, p.featured, p.isGrail, p.playerTribute ?? null]);
  await audit({ query } as never, 'PRODUCT_ADDED', admin.name, `Added product "${p.name}".`);
  return json({ id: rows[0].id }, 201);
});
