import { audit, query } from '@/lib/db';
import { handler, json, parseBody, requireAdmin } from '@/lib/http';
import { categorySchema } from '@/lib/validation';

export const POST = handler(async (req: Request) => {
  const admin = await requireAdmin();
  const c = await parseBody(req, categorySchema);
  const { rows } = await query(
    'INSERT INTO categories (name, slug, description, highlight_era) VALUES ($1,$2,$3,$4) RETURNING id',
    [c.name, c.slug, c.description, c.highlightEra]);
  await audit({ query } as never, 'CATEGORY_ADDED', admin.name, `Added category "${c.name}".`);
  return json({ id: rows[0].id }, 201);
});
