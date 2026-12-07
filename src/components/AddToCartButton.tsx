'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ShoppingBag } from 'lucide-react';
import { api, ApiError } from '@/lib/api-client';

export default function AddToCartButton({ productId, stock, compact = false }: { productId: string; stock: number; compact?: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<'idle' | 'busy' | 'added'>('idle');
  const [error, setError] = useState('');

  async function add() {
    setState('busy'); setError('');
    try {
      await api('/api/cart', 'POST', { productId, quantity: 1 });
      setState('added');
      router.refresh(); // updates the cart badge in the navbar
      setTimeout(() => setState('idle'), 1600);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not add to cart.');
      setState('idle');
    }
  }

  if (stock <= 0) return <button disabled className={`btn btn-secondary ${compact ? '!px-3 !py-2 text-xs' : 'w-full'}`}>Sold out</button>;
  return (
    <div className={compact ? '' : 'w-full'}>
      <button onClick={add} disabled={state === 'busy'} className={`btn ${state === 'added' ? 'bg-emerald-500 text-zinc-950' : compact ? 'btn-secondary hover:!bg-amber-500 hover:!text-zinc-950' : 'btn-primary'} ${compact ? '!px-3 !py-2 text-xs' : 'w-full'}`}>
        {state === 'added' ? <><Check className="h-4 w-4" /> Added</> : <><ShoppingBag className="h-4 w-4" /> {compact ? 'Add' : 'Add to cart'}</>}
      </button>
      {error && <p role="alert" className="field-error">{error}</p>}
    </div>
  );
}
