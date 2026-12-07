import Link from 'next/link';
import { ArrowRight, BadgeCheck, Recycle, Truck, Tag } from 'lucide-react';
import { featuredProducts, listCategories } from '@/lib/queries';
import ProductCard from '@/components/ProductCard';

export const dynamic = 'force-dynamic';

export default async function Home({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const sp = await searchParams;
  const [featured, categories] = await Promise.all([featuredProducts(4), listCategories()]);

  return (
    <>
      {sp.denied === 'admin' && (
        <div role="alert" className="bg-rose-950 px-4 py-3 text-center text-sm text-rose-200">
          Access denied – that area is for administrators only.
        </div>
      )}

      {/* Hero */}
      <section className="relative isolate overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/hero_vintage_jersey_wall_1791810969306.jpg" alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-40" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-zinc-950 via-zinc-950/60 to-zinc-950/30" />
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 sm:py-32 lg:px-8">
          <h1 className="max-w-3xl text-5xl font-black uppercase leading-[0.95] text-white sm:text-7xl">
            Wear the shirt <br /> they won it in.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-zinc-300">
            Authenticated vintage jerseys from 1980–2005 – Arsenal’s Double, Jordan’s Bulls, the 1995 Springboks. One of each. Once it’s gone, it’s gone.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/shop" className="btn btn-primary">Browse the archive <ArrowRight className="h-4 w-4" /></Link>
            <Link href="/shop?grail=1" className="btn btn-outline">View grail pieces</Link>
          </div>
        </div>
      </section>

      {/* Promotions */}
      <section aria-label="Offers" className="border-y border-zinc-800 bg-zinc-900/50">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 py-6 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div className="flex items-start gap-3"><Truck className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" /><p className="text-sm text-zinc-300"><strong className="text-white">Free standard shipping</strong> on orders of $150 or more.</p></div>
          <div className="flex items-start gap-3"><Tag className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" /><p className="text-sm text-zinc-300">Use <strong className="font-mono text-white">VINTAGE10</strong> for 10% off, or <strong className="font-mono text-white">CUT2026</strong> for $15 off (CUT students).</p></div>
          <div className="flex items-start gap-3"><BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" /><p className="text-sm text-zinc-300"><strong className="text-white">Certificate of Authenticity</strong> with every jersey.</p></div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold text-white">Shop by sport</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {categories.map(c => (
            <Link key={c.id} href={`/shop?category=${c.slug}`} className="card group p-5 transition hover:border-amber-500/50">
              <h3 className="text-lg font-bold text-white group-hover:text-amber-400">{c.name}</h3>
              <p className="mt-1 line-clamp-3 text-xs text-zinc-400">{c.description}</p>
              <p className="mt-4 font-mono text-xs text-zinc-500">{c.itemCount} items · {c.highlightEra}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between">
          <h2 className="text-3xl font-bold text-white">Featured pieces</h2>
          <Link href="/shop" className="text-sm font-medium text-amber-400 hover:text-amber-300">See everything</Link>
        </div>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* Story */}
      <section className="mx-auto mt-20 grid max-w-7xl gap-8 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
        {[
          { icon: BadgeCheck, t: 'Authenticity first', d: 'Each jersey is inspected, graded (Mint with Tags → Collector Grail) and certified with a unique code.' },
          { icon: Recycle, t: 'Circular fashion', d: 'We re-home classic garments instead of letting them end up in landfill.' },
          { icon: Tag, t: 'One-of-one stock', d: 'Live stock counts are enforced in the database so the same shirt can never be sold twice.' }
        ].map(({ icon: Icon, t, d }) => (
          <div key={t} className="card p-6"><Icon className="h-6 w-6 text-amber-400" /><h3 className="mt-3 text-lg font-bold text-white">{t}</h3><p className="mt-1 text-sm text-zinc-400">{d}</p></div>
        ))}
      </section>
    </>
  );
}
