import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BadgeCheck, ChevronLeft } from 'lucide-react';
import { getProduct, relatedProducts } from '@/lib/queries';
import { isId } from '@/lib/validation';
import { money } from '@/lib/format';
import AddToCartButton from '@/components/AddToCartButton';
import ProductCard, { StockLabel } from '@/components/ProductCard';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = isId(id) ? await getProduct(id) : null;
  return { title: p?.name ?? 'Product not found' };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = isId(id) ? await getProduct(id) : null;
  if (!p) notFound();
  const related = await relatedProducts(p);
  const saving = p.originalPrice && p.originalPrice > p.price ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100) : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link href="/shop" className="inline-flex items-center gap-1 text-sm text-zinc-400 hover:text-white"><ChevronLeft className="h-4 w-4" /> Back to shop</Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.image} alt={`${p.name} jersey`} className="aspect-[4/3] w-full object-cover" />
        </div>
        <div>
          <p className="text-sm font-semibold text-amber-400">{p.category} · {p.team}</p>
          <h1 className="mt-1 text-3xl font-black text-white sm:text-4xl">{p.name}</h1>
          <div className="mt-4 flex items-baseline gap-3">
            <span className="font-mono text-3xl font-bold text-white">{money(p.price)}</span>
            {saving > 0 && <><span className="font-mono text-lg text-zinc-500 line-through">{money(p.originalPrice!)}</span><span className="text-sm font-semibold text-emerald-400">Save {saving}%</span></>}
          </div>
          <p className="mt-2 text-sm"><StockLabel stock={p.stock} /></p>
          <p className="mt-5 leading-relaxed text-zinc-300">{p.description}</p>

          <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
            {[['Year', `${p.year} (${p.era})`], ['Size', p.size], ['Condition', p.condition], ['Player tribute', p.playerTribute ?? '—']].map(([k, v]) => (
              <div key={k} className="border-b border-zinc-800 pb-2"><dt className="text-xs text-zinc-500">{k}</dt><dd className="font-medium text-zinc-100">{v}</dd></div>
            ))}
          </dl>
          <p className="mt-4 flex items-center gap-2 text-xs text-zinc-400"><BadgeCheck className="h-4 w-4 text-amber-400" /> Certificate of Authenticity: <span className="font-mono text-zinc-200">{p.certificateCode}</span></p>

          <div className="mt-8 max-w-sm"><AddToCartButton productId={p.id} stock={p.stock} /></div>
          <p className="mt-3 text-xs text-zinc-500">One-of-a-kind vintage items: quantities are limited to the stock shown.</p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16"><h2 className="text-2xl font-bold text-white">More from {p.category}</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{related.map(r => <ProductCard key={r.id} product={r} />)}</div></section>
      )}
    </div>
  );
}
