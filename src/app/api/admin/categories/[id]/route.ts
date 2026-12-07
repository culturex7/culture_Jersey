import { audit, query } from '@/lib/db';
import { handler, json, parseBody, requireAdmin, HttpError } from '@/lib/http';
import { categorySchema, isId } from '@/lib/validation';

type Ctx = { params: Promise<{ id: string }> };

export const PUT = handler(async (req: Request, ctx: Ctx) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  if (!isId(id)) throw new HttpError(404, 'Category not found.');
  const c = await parseBody(req, categorySchema);
  const r = await query('UPDATE categories SET name=$2, slug=$3, description=$4, highlight_era=$5 WHERE id=$1 RETURNING id',
    [id, c.name, c.slug, c.description, c.highlightEra]);
  if (!r.rowCount) throw new HttpError(404, 'Category not found.');
  await audit({ query } as never, 'CATEGORY_UPDATED', admin.name, `Updated category "${c.name}".`);
  return json({ ok: true });
});

export const DELETE = handler(async (_req: Request, ctx: Ctx) => {
  const admin = await requireAdmin();
  const { id } = await ctx.params;
  if (!isId(id)) throw new HttpError(404, 'Category not found.');
  const used = await query('SELECT COUNT(*)::int AS n FROM products WHERE category_id = $1', [id]);
  if (used.rows[0].n > 0)
    throw new HttpError(409, `This category still has ${used.rows[0].n} product(s). Move or delete them first.`);
  const r = await query('DELETE FROM categories WHERE id = $1 RETURNING name', [id]);
  if (!r.rowCount) throw new HttpError(404, 'Category not found.');
  await audit({ query } as never, 'CATEGORY_DELETED', admin.name, `Deleted category "${r.rows[0].name}".`);
  return json({ ok: true });
});
