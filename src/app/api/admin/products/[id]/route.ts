import { audit, query } from '@/lib/db';
import { handler, json, parseBody, requireAdmin, HttpError } from '@/lib/http';
import { isId, productSchema } from '@/lib/validation';

type Ctx = { params: Promise<{ id: string }> };

export const PUT = handler(async (req: Request, ctx: Ctx) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  if (!isId(id)) throw new HttpError(404, 'Product not found.');
  const p = await parseBody(req, productSchema);
  const r = await query(
    `UPDATE products SET category_id=$2, name=$3, team=$4, era=$5, year_release=$6, size=$7, condition=$8, price=$9,
        original_price=$10, stock=$11, description=$12, image_url=$13, featured=$14, is_grail=$15, player_tribute=$16,
        updated_at=NOW() WHERE id=$1 RETURNING id`,
    [id, p.categoryId, p.name, p.team, p.era, p.year, p.size, p.condition, p.price, p.originalPrice, p.stock,
     p.description, p.image, p.featured, p.isGrail, p.playerTribute ?? null]);
  if (!r.rowCount) throw new HttpError(404, 'Product not found.');
  await audit({ query } as never, 'PRODUCT_UPDATED', admin.name, `Updated product "${p.name}".`);
  return json({ ok: true });
});

export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  if (!isId(id)) throw new HttpError(404, 'Product not found.');
  const r = await query('DELETE FROM products WHERE id = $1 RETURNING name', [id]); // order history keeps its snapshot
  if (!r.rowCount) throw new HttpError(404, 'Product not found.');
  await audit({ query } as never, 'PRODUCT_DELETED', admin.name, `Deleted product "${r.rows[0].name}".`);
  return json({ ok: true });
});
