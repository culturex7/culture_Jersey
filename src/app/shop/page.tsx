import Link from 'next/link';
import { Search } from 'lucide-react';
import { listCategories, listProducts, type ProductFilters } from '@/lib/queries';
import ProductCard from '@/components/ProductCard';
import { CONDITIONS, ERAS } from '@/lib/types';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Shop the archive' };

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

export default async function Shop({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = one(sp.q).slice(0, 100);
  const category = one(sp.category) || 'all';
  const era = one(sp.era);
  const condition = one(sp.condition);
  const sort = (one(sp.sort) || 'newest') as NonNullable<ProductFilters['sort']>;
  const min = one(sp.min) ? Number(one(sp.min)) : undefined;
  const max = one(sp.max) ? Number(one(sp.max)) : undefined;
  const inStock = one(sp.inStock) === '1';
  const grail = one(sp.grail) === '1';

  const [categories, products] = await Promise.all([
    listCategories(),
    listProducts({
      q, category, min, max, inStock, grail, sort,
      era: (ERAS as readonly string[]).includes(era) ? era : undefined,
      condition: (CONDITIONS as readonly string[]).includes(condition) ? condition : undefined
    })
  ]);
  const hasFilters = q || category !== 'all' || era || condition || min !== undefined || max !== undefined || inStock || grail;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-4xl font-black text-white">The archive</h1>
      <p className="mt-1 text-zinc-400">{products.length} jersey{products.length === 1 ? '' : 's'} {hasFilters ? 'match your filters' : 'in the vault'}</p>

      {/* Category chips */}
      <nav aria-label="Categories" className="mt-6 flex flex-wrap gap-2">
        <Link href="/shop" className={`rounded-lg border px-3 py-1.5 text-sm ${category === 'all' && !grail ? 'border-amber-500 bg-amber-500/10 text-amber-300' : 'border-zinc-700 text-zinc-300 hover:border-zinc-500'}`}>All</Link>
        {categories.map(c => (
          <Link key={c.id} href={`/shop?category=${c.slug}`} className={`rounded-lg border px-3 py-1.5 text-sm ${category === c.slug ? 'border-amber-500 bg-amber-500/10 text-amber-300' : 'border-zinc-700 text-zinc-300 hover:border-zinc-500'}`}>
            {c.name} <span className="font-mono text-xs text-zinc-500">{c.itemCount}</span>
          </Link>
        ))}
      </nav>

      {/* Search + filters: a plain GET form, so it works without JavaScript and every filter is a shareable URL */}
      <form method="get" action="/shop" className="card mt-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="sm:col-span-2">
          <label htmlFor="q" className="label">Search</label>
          <div className="relative"><Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
            <input id="q" name="q" defaultValue={q} maxLength={100} placeholder="Team, player, year…" className="input !pl-9" /></div>
        </div>
        <div><label htmlFor="category" className="label">Sport</label>
          <select id="category" name="category" defaultValue={category} className="input">
            <option value="all">All sports</option>{categories.map(c => <option key={c.id} value={c.slug}>{c.name}</option>)}</select></div>
        <div><label htmlFor="era" className="label">Era</label>
          <select id="era" name="era" defaultValue={era} className="input"><option value="">Any</option>{ERAS.map(e => <option key={e}>{e}</option>)}</select></div>
        <div><label htmlFor="sort" className="label">Sort by</label>
          <select id="sort" name="sort" defaultValue={sort} className="input">
            <option value="newest">Newest</option><option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option><option value="name">Name A–Z</option></select></div>
        <div><label htmlFor="condition" className="label">Condition</label>
          <select id="condition" name="condition" defaultValue={condition} className="input"><option value="">Any</option>{CONDITIONS.map(c => <option key={c}>{c}</option>)}</select></div>
        <div className="flex gap-2">
          <div className="flex-1"><label htmlFor="min" className="label">Min $</label><input id="min" name="min" type="number" min={0} defaultValue={min ?? ''} className="input" /></div>
          <div className="flex-1"><label htmlFor="max" className="label">Max $</label><input id="max" name="max" type="number" min={0} defaultValue={max ?? ''} className="input" /></div>
        </div>
        <label className="flex items-center gap-2 self-end pb-2 text-sm text-zinc-300"><input type="checkbox" name="inStock" value="1" defaultChecked={inStock} className="accent-amber-500" /> In stock only</label>
        <label className="flex items-center gap-2 self-end pb-2 text-sm text-zinc-300"><input type="checkbox" name="grail" value="1" defaultChecked={grail} className="accent-amber-500" /> Grail pieces</label>
        <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-2">
          <button className="btn btn-primary">Apply</button>
          {hasFilters && <Link href="/shop" className="btn btn-outline">Clear</Link>}
        </div>
      </form>

      {products.length === 0 ? (
        <div className="card mt-8 p-12 text-center"><p className="text-lg font-semibold text-white">No jerseys match those filters</p><p className="mt-1 text-sm text-zinc-400">Try removing a filter or searching for a different team.</p></div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{products.map(p => <ProductCard key={p.id} product={p} />)}</div>
      )}
    </div>
  );
}
