'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api-client';

export default function DeleteButton({ url, label }: { url: string; label: string }) {
  const router = useRouter();
  const [error, setError] = useState('');
  async function del() {
    if (!window.confirm(`Delete "${label}"? This cannot be undone.`)) return;
    try { await api(url, 'DELETE'); router.refresh(); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Delete failed'); }
  }
  return <span><button onClick={del} aria-label={`Delete ${label}`} className="rounded p-1.5 text-zinc-400 hover:bg-rose-500/10 hover:text-rose-400"><Trash2 className="h-4 w-4" /></button>{error && <span role="alert" className="ml-2 text-xs text-rose-400">{error}</span>}</span>;
}
