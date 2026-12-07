'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Check, X } from 'lucide-react';
import { api, ApiError } from '@/lib/api-client';
import type { Category } from '@/lib/types';
import DeleteButton from './DeleteButton';

const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
type Draft = { name: string; slug: string; description: string; highlightEra: string };
const empty: Draft = { name: '', slug: '', description: '', highlightEra: '' };

export default function CategoryManager({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(empty);
  const [editId, setEditId] = useState<string | null>(null);
  const [edit, setEdit] = useState<Draft>(empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');

  async function run(fn: () => Promise<unknown>, done: () => void) {
    setErrors({}); setMessage('');
    try { await fn(); done(); router.refresh(); }
    catch (e) { if (e instanceof ApiError) { setErrors(e.fields); setMessage(e.message); } else setMessage('Network error.'); }
  }

  return (
    <div className="mt-6 space-y-6">
      {message && <p role="alert" className="rounded-lg bg-rose-950 px-4 py-3 text-sm text-rose-200">{message}</p>}
      <form className="card grid gap-3 p-5 sm:grid-cols-2" noValidate onSubmit={e => { e.preventDefault(); run(() => api('/api/admin/categories', 'POST', draft), () => setDraft(empty)); }}>
        <h2 className="font-bold text-white sm:col-span-2">Add category</h2>
        <div><label htmlFor="c-name" className="label">Name</label><input id="c-name" className="input" value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value, slug: slugify(e.target.value) })} />{errors.name && <p className="field-error">{errors.name}</p>}</div>
        <div><label htmlFor="c-slug" className="label">Slug</label><input id="c-slug" className="input font-mono" value={draft.slug} onChange={e => setDraft({ ...draft, slug: e.target.value })} />{errors.slug && <p className="field-error">{errors.slug}</p>}</div>
        <div className="sm:col-span-2"><label htmlFor="c-desc" className="label">Description</label><input id="c-desc" className="input" value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} /></div>
        <div><label htmlFor="c-era" className="label">Highlight era (e.g. 1990 - 1999)</label><input id="c-era" className="input" value={draft.highlightEra} onChange={e => setDraft({ ...draft, highlightEra: e.target.value })} /></div>
        <div className="flex items-end"><button className="btn btn-primary">Add category</button></div>
      </form>

      <div className="card overflow-x-auto"><table className="w-full text-sm">
        <thead><tr className="border-b border-zinc-800 text-left text-xs text-zinc-400"><th className="p-3">Name</th><th>Slug</th><th>Description</th><th className="text-right">Items</th><th className="p-3 text-right">Actions</th></tr></thead>
        <tbody>{categories.map(c => editId === c.id ? (
          <tr key={c.id} className="border-b border-zinc-800/60">
            <td className="p-2"><input aria-label="Name" className="input" value={edit.name} onChange={e => setEdit({ ...edit, name: e.target.value })} /></td>
            <td className="p-2"><input aria-label="Slug" className="input font-mono" value={edit.slug} onChange={e => setEdit({ ...edit, slug: e.target.value })} /></td>
            <td className="p-2"><input aria-label="Description" className="input" value={edit.description} onChange={e => setEdit({ ...edit, description: e.target.value })} /></td>
            <td className="text-right font-mono">{c.itemCount}</td>
            <td className="p-2 text-right whitespace-nowrap">
              <button aria-label="Save" className="rounded p-1.5 text-emerald-400 hover:bg-zinc-800" onClick={() => run(() => api(`/api/admin/categories/${c.id}`, 'PUT', edit), () => setEditId(null))}><Check className="h-4 w-4" /></button>
              <button aria-label="Cancel" className="rounded p-1.5 text-zinc-400 hover:bg-zinc-800" onClick={() => setEditId(null)}><X className="h-4 w-4" /></button></td>
          </tr>
        ) : (
          <tr key={c.id} className="border-b border-zinc-800/60"><td className="p-3 font-medium text-white">{c.name}</td><td className="font-mono text-zinc-400">{c.slug}</td><td className="max-w-xs truncate text-zinc-400">{c.description}</td>
            <td className="text-right font-mono">{c.itemCount}</td>
            <td className="p-3 text-right whitespace-nowrap"><button aria-label={`Edit ${c.name}`} className="rounded p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white" onClick={() => { setEditId(c.id); setEdit({ name: c.name, slug: c.slug, description: c.description, highlightEra: c.highlightEra }); }}><Pencil className="h-4 w-4" /></button>
              <DeleteButton url={`/api/admin/categories/${c.id}`} label={c.name} /></td></tr>))}</tbody></table></div>
    </div>
  );
}
