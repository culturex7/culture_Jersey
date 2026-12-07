'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Minus, Plus, Trash2, ShoppingBag } from 'lucide-react';
import { api, ApiError } from '@/lib/api-client';
import { computeTotals, COUPONS, FREE_SHIPPING_THRESHOLD, isValidCoupon, type ShippingMethod } from '@/lib/pricing';
import { money } from '@/lib/format';
import type { CartLine } from '@/lib/types';

export default function CartView({ initial, signedIn }: { initial: CartLine[]; signedIn: boolean }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [shipping, setShipping] = useState<ShippingMethod>('standard');
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function mutate(fn: () => Promise<{ items: CartLine[] }>) {
    setBusy(true); setError('');
    try { const r = await fn(); setItems(r.items); router.refresh(); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Could not update your cart.'); }
    finally { setBusy(false); }
  }
  const setQty = (id: string, q: number) => mutate(() => api('/api/cart', 'PATCH', { productId: id, quantity: q }));
  const remove = (id: string) => mutate(() => api('/api/cart', 'DELETE', { productId: id }));

  function applyCoupon(e: React.FormEvent) {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    if (isValidCoupon(code)) { setCoupon(code); setCouponMsg({ ok: true, text: `${COUPONS[code]} applied` }); }
    else { setCoupon(''); setCouponMsg({ ok: false, text: 'Invalid coupon. Try CUT2026 or VINTAGE10' }); }
  }

  const subtotal = items.reduce((s, l) => s + l.price * l.quantity, 0);
  const t = computeTotals(subtotal, shipping, coupon);
  const hasProblem = items.some(l => l.stock < l.quantity || l.stock === 0);

  if (items.length === 0) {
    return (
      <div className="card mt-8 p-12 text-center">
        <ShoppingBag className="mx-auto h-10 w-10 text-zinc-600" />
        <p className="mt-3 text-lg font-semibold text-white">Your cart is empty</p>
        <Link href="/shop" className="btn btn-primary mt-5">Browse the archive</Link>
      </div>
    );
  }

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        {error && <p role="alert" className="rounded-lg bg-rose-950 px-4 py-3 text-sm text-rose-200">{error}</p>}
        {items.map(l => (
          <div key={l.productId} className="card flex gap-4 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={l.image} alt="" className="h-24 w-32 shrink-0 rounded-lg object-cover" />
            <div className="flex flex-1 flex-col justify-between">
              <div className="flex justify-between gap-3">
                <div>
                  <Link href={`/product/${l.productId}`} className="font-semibold text-white hover:text-amber-400">{l.name}</Link>
                  <p className="text-xs text-zinc-400">{l.team} · Size {l.size}</p>
                  {l.stock < l.quantity && <p className="mt-1 text-xs text-rose-400">{l.stock === 0 ? 'Sold out – please remove' : `Only ${l.stock} available`}</p>}
                </div>
                <p className="font-mono font-bold text-white">{money(l.price * l.quantity)}</p>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <div className="flex items-center gap-1 rounded-lg border border-zinc-700">
                  <button disabled={busy} aria-label="Decrease quantity" onClick={() => setQty(l.productId, l.quantity - 1)} className="p-2 hover:bg-zinc-800 disabled:opacity-50"><Minus className="h-3.5 w-3.5" /></button>
                  <span className="w-8 text-center font-mono text-sm" aria-live="polite">{l.quantity}</span>
                  <button disabled={busy || l.quantity >= l.stock} aria-label="Increase quantity" onClick={() => setQty(l.productId, l.quantity + 1)} className="p-2 hover:bg-zinc-800 disabled:opacity-40"><Plus className="h-3.5 w-3.5" /></button>
                </div>
                <button disabled={busy} onClick={() => remove(l.productId)} className="flex items-center gap-1 text-xs text-zinc-400 hover:text-rose-400"><Trash2 className="h-3.5 w-3.5" /> Remove</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <aside className="card h-fit space-y-5 p-5 lg:sticky lg:top-24">
        <h2 className="text-lg font-bold text-white">Order summary</h2>

        <fieldset>
          <legend className="label">Delivery</legend>
          <div className="grid grid-cols-2 gap-2">
            {(['standard', 'express'] as const).map(m => (
              <label key={m} className={`cursor-pointer rounded-lg border p-3 text-sm ${shipping === m ? 'border-amber-500 bg-amber-500/10' : 'border-zinc-700'}`}>
                <input type="radio" name="ship" className="sr-only" checked={shipping === m} onChange={() => setShipping(m)} />
                <span className="block font-semibold capitalize text-white">{m}</span>
                <span className="text-xs text-zinc-400">{m === 'express' ? '$25.00 · 2-3 days' : subtotal >= FREE_SHIPPING_THRESHOLD ? 'FREE' : '$10.00 · 5-7 days'}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <form onSubmit={applyCoupon}>
          <label htmlFor="coupon" className="label">Coupon code</label>
          <div className="flex gap-2"><input id="coupon" value={couponInput} onChange={e => setCouponInput(e.target.value)} placeholder="CUT2026" className="input font-mono uppercase" /><button className="btn btn-secondary">Apply</button></div>
          {couponMsg && <p className={`mt-1 text-xs ${couponMsg.ok ? 'text-emerald-400' : 'text-rose-400'}`}>{couponMsg.text}</p>}
        </form>

        <dl className="space-y-2 border-t border-zinc-800 pt-4 text-sm">
          <div className="flex justify-between text-zinc-300"><dt>Subtotal</dt><dd className="font-mono">{money(t.subtotal)}</dd></div>
          <div className="flex justify-between text-zinc-300"><dt>Shipping</dt><dd className="font-mono">{t.shippingFee === 0 ? 'FREE' : money(t.shippingFee)}</dd></div>
          {t.discount > 0 && <div className="flex justify-between text-emerald-400"><dt>Discount</dt><dd className="font-mono">−{money(t.discount)}</dd></div>}
          <div className="flex justify-between border-t border-zinc-800 pt-3 text-base font-bold text-white"><dt>Total</dt><dd className="font-mono">{money(t.total)}</dd></div>
        </dl>

        {signedIn ? (
          <Link aria-disabled={hasProblem} href={hasProblem ? '#' : `/checkout?ship=${shipping}${coupon ? `&coupon=${coupon}` : ''}`} className={`btn btn-primary w-full ${hasProblem ? 'pointer-events-none opacity-50' : ''}`}>Proceed to checkout</Link>
        ) : (
          <div className="space-y-2">
            <Link href="/login?next=/cart" className="btn btn-primary w-full">Sign in to check out</Link>
            <p className="text-center text-xs text-zinc-500">Your cart is saved and will follow you after you sign in. <Link className="text-amber-400" href="/register">Create an account</Link></p>
          </div>
        )}
        <p className="text-center text-xs text-zinc-500">Totals are recalculated on the server at checkout.</p>
      </aside>
    </div>
  );
}
