import { handler, json } from '@/lib/http';
import { listProducts } from '@/lib/queries';

// Public catalogue API: /api/products?q=arsenal&category=football&sort=price-asc&inStock=1
export const GET = handler(async (req: Request) => {
  const sp = new URL(req.url).searchParams;
  const num = (k: string) => (sp.get(k) ? Number(sp.get(k)) : undefined);
  const sort = sp.get('sort') as 'newest' | 'price-asc' | 'price-desc' | 'name' | null;
  const products = await listProducts({
    q: sp.get('q') ?? undefined, category: sp.get('category') ?? undefined, era: sp.get('era') ?? undefined,
    min: num('min'), max: num('max'), inStock: sp.get('inStock') === '1', grail: sp.get('grail') === '1',
    sort: sort ?? undefined
  });
  return json({ products });
});
