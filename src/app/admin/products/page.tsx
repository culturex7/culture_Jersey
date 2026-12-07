import Link from 'next/link';
import { Pencil, Plus } from 'lucide-react';
import { listProducts } from '@/lib/queries';
import { money } from '@/lib/format';
import DeleteButton from '@/components/DeleteButton';

export const metadata = { title: 'Manage products' };

export default async function AdminProducts() {
  const products = await listProducts({ sort: 'newest' });
  return (
    <div>
      <div className="flex items-center justify-between"><h1 className="text-3xl font-black text-white">Products</h1>
        <Link href="/admin/products/new" className="btn btn-primary"><Plus className="h-4 w-4" /> Add product</Link></div>
      <div className="card mt-6 overflow-x-auto"><table className="w-full text-sm">
        <thead><tr className="border-b border-zinc-800 text-left text-xs text-zinc-400"><th className="p-3">Product</th><th>Category</th><th className="text-right">Price</th><th className="text-right">Stock</th><th className="p-3 text-right">Actions</th></tr></thead>
        <tbody>{products.map(p => (
          <tr key={p.id} className="border-b border-zinc-800/60">
            <td className="p-3"><div className="flex items-center gap-3">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={p.image} alt="" className="h-10 w-14 rounded object-cover" /><div><p className="font-medium text-white">{p.name}</p><p className="text-xs text-zinc-500">{p.team} · {p.year}</p></div></div></td>
            <td className="text-zinc-300">{p.category}</td><td className="text-right font-mono">{money(p.price)}</td>
            <td className={`text-right font-mono ${p.stock === 0 ? 'text-rose-400' : ''}`}>{p.stock}</td>
            <td className="p-3 text-right whitespace-nowrap"><Link href={`/admin/products/${p.id}/edit`} aria-label={`Edit ${p.name}`} className="inline-block rounded p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"><Pencil className="h-4 w-4" /></Link><DeleteButton url={`/api/admin/products/${p.id}`} label={p.name} /></td>
          </tr>))}</tbody></table></div>
    </div>
  );
}
