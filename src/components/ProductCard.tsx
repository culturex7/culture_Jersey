import Link from 'next/link';
import { Sparkles } from 'lucide-react';
import { money } from '@/lib/format';
import type { Product } from '@/lib/types';
import AddToCartButton from './AddToCartButton';

export function StockLabel({ stock }: { stock: number }) {
  if (stock <= 0) return <span className="font-medium text-rose-400">Sold out</span>;
  if (stock <= 2) return <span className="font-mono text-amber-400">Only {stock} left</span>;
  return <span className="font-mono text-emerald-400">{stock} in stock</span>;
}

export default function ProductCard({ product: p }: { product: Product }) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/80 transition hover:-translate-y-1 hover:border-zinc-700">
      <Link href={`/product/${p.id}`} className="relative block aspect-[4/3] overflow-hidden bg-zinc-950">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.image} alt={`${p.name} jersey`} loading="lazy" className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${p.stock <= 0 ? 'opacity-50 grayscale' : ''}`} />
        {p.isGrail && (
          <span className="absolute left-3 top-3 flex items-center gap-1 rounded-md bg-amber-500 px-2 py-1 text-[10px] font-black uppercase tracking-wider text-zinc-950">
            <Sparkles className="h-3 w-3" /> Grail
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <p className="flex flex-wrap items-center gap-x-1.5 text-xs font-medium text-zinc-400">
            <span className="font-semibold text-amber-400">{p.team}</span><span aria-hidden>·</span>
            <span>{p.year}</span><span aria-hidden>·</span><span className="font-mono">Size {p.size}</span>
          </p>
          <h3 className="mt-2 line-clamp-2 text-base font-bold text-white"><Link href={`/product/${p.id}`} className="hover:text-amber-400">{p.name}</Link></h3>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-400">{p.description}</p>
        </div>
        <div className="mt-5 flex items-end justify-between gap-3 border-t border-zinc-800/80 pt-4">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-lg font-bold tabular-nums text-white">{money(p.price)}</span>
              {p.originalPrice && p.originalPrice > p.price && <span className="font-mono text-xs tabular-nums text-zinc-500 line-through">{money(p.originalPrice)}</span>}
            </div>
            <div className="mt-0.5 text-[11px]"><StockLabel stock={p.stock} /></div>
          </div>
          <AddToCartButton productId={p.id} stock={p.stock} compact />
        </div>
      </div>
    </article>
  );
}
