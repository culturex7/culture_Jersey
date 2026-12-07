'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api-client';
import { CONDITIONS, ERAS, SIZES, type Category, type Product } from '@/lib/types';

export default function ProductForm({ categories, images, product }: { categories: Category[]; images: string[]; product?: Product }) {
  const router = useRouter();
  const [v, setV] = useState({
    name: product?.name ?? '', team: product?.team ?? '', categoryId: product?.categoryId ?? categories[0]?.id ?? '',
    era: product?.era ?? '90s', year: String(product?.year ?? 1995), size: product?.size ?? 'L', condition: product?.condition ?? 'Excellent Vintage',
    price: String(product?.price ?? ''), originalPrice: product?.originalPrice == null ? '' : String(product.originalPrice), stock: String(product?.stock ?? 1),
    image: product?.image ?? images[0] ?? '', description: product?.description ?? '', playerTribute: product?.playerTribute ?? '',
    featured: product?.featured ?? false, isGrail: product?.isGrail ?? false
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setV({ ...v, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErrors({}); setMessage('');
    try {
      if (product) await api(`/api/admin/products/${product.id}`, 'PUT', v); else await api('/api/admin/products', 'POST', v);
      router.push('/admin/products'); router.refresh();
    } catch (err) {
      if (err instanceof ApiError) { setErrors(err.fields); setMessage(err.message); } else setMessage('Network error.');
    } finally { setBusy(false); }
  }
  const err = (k: string) => errors[k] && <p className="field-error">{errors[k]}</p>;

  return (
    <form onSubmit={submit} noValidate className="card mt-6 grid gap-4 p-6 sm:grid-cols-2">
      {message && <p role="alert" className="rounded-lg bg-rose-950 px-4 py-3 text-sm text-rose-200 sm:col-span-2">{message}</p>}
      <div className="sm:col-span-2"><label htmlFor="name" className="label">Product name</label><input id="name" className="input" value={v.name} onChange={set('name')} />{err('name')}</div>
      <div><label htmlFor="team" className="label">Team</label><input id="team" className="input" value={v.team} onChange={set('team')} />{err('team')}</div>
      <div><label htmlFor="categoryId" className="label">Category</label><select id="categoryId" className="input" value={v.categoryId} onChange={set('categoryId')}>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>{err('categoryId')}</div>
      <div><label htmlFor="era" className="label">Era</label><select id="era" className="input" value={v.era} onChange={set('era')}>{ERAS.map(x => <option key={x}>{x}</option>)}</select></div>
      <div><label htmlFor="year" className="label">Year (1970–2010)</label><input id="year" type="number" className="input" value={v.year} onChange={set('year')} />{err('year')}</div>
      <div><label htmlFor="size" className="label">Size</label><select id="size" className="input" value={v.size} onChange={set('size')}>{SIZES.map(x => <option key={x}>{x}</option>)}</select></div>
      <div><label htmlFor="condition" className="label">Condition</label><select id="condition" className="input" value={v.condition} onChange={set('condition')}>{CONDITIONS.map(x => <option key={x}>{x}</option>)}</select></div>
      <div><label htmlFor="price" className="label">Price (USD)</label><input id="price" type="number" step="0.01" min="0" className="input" value={v.price} onChange={set('price')} />{err('price')}</div>
      <div><label htmlFor="originalPrice" className="label">Original price (optional)</label><input id="originalPrice" type="number" step="0.01" min="0" className="input" value={v.originalPrice} onChange={set('originalPrice')} />{err('originalPrice')}</div>
      <div><label htmlFor="stock" className="label">Stock</label><input id="stock" type="number" min="0" className="input" value={v.stock} onChange={set('stock')} />{err('stock')}</div>
      <div><label htmlFor="playerTribute" className="label">Player tribute (optional)</label><input id="playerTribute" className="input" value={v.playerTribute} onChange={set('playerTribute')} />{err('playerTribute')}</div>
      <div className="sm:col-span-2"><label htmlFor="image" className="label">Image (pick a bundled image or paste an https:// URL)</label>
        <input id="image" list="img-list" className="input font-mono" value={v.image} onChange={set('image')} /><datalist id="img-list">{images.map(i => <option key={i} value={i} />)}</datalist>{err('image')}</div>
      <div className="sm:col-span-2"><label htmlFor="description" className="label">Description</label><textarea id="description" rows={4} className="input" value={v.description} onChange={set('description')} />{err('description')}</div>
      <label className="flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={v.featured} onChange={set('featured')} className="accent-amber-500" /> Featured on home page</label>
      <label className="flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={v.isGrail} onChange={set('isGrail')} className="accent-amber-500" /> Grail piece</label>
      <div className="sm:col-span-2"><button disabled={busy} className="btn btn-primary">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : product ? 'Save changes' : 'Create product'}</button></div>
    </form>
  );
}
