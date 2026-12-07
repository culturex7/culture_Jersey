'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Loader2, ShieldCheck } from 'lucide-react';
import { api, ApiError } from '@/lib/api-client';
import { computeTotals, isValidCoupon, type ShippingMethod } from '@/lib/pricing';
import { money } from '@/lib/format';
import type { CartLine } from '@/lib/types';
import PaymentFields, { initialPayment, type PaymentState } from './PaymentFields';

interface Props {
  lines: CartLine[]; initialShipping: ShippingMethod; initialCoupon: string; sandbox: boolean;
  user: { name: string; email: string; phone: string | null };
}

export default function CheckoutForm({ lines, initialShipping, initialCoupon, sandbox, user }: Props) {
  const router = useRouter();
  const [f, setF] = useState({
    customerName: user.name, customerEmail: user.email, customerPhone: user.phone ?? '',
    street: '', city: 'Chinhoyi', country: 'Zimbabwe', postalCode: ''
  });
  const [shipping, setShipping] = useState<ShippingMethod>(initialShipping);
  const [coupon, setCoupon] = useState(initialCoupon);
  const [pay, setPay] = useState<PaymentState>(initialPayment);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<{ reason: string; orderNumber: string } | null>(null);
  const [formError, setFormError] = useState('');

  const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
  const t = computeTotals(subtotal, shipping, isValidCoupon(coupon) ? coupon : '');
  const setField = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErrors({}); setFormError(''); setFailure(null);
    try {
      const res = await api<{ orderNumber: string }>('/api/checkout', 'POST', {
        ...f, shippingMethod: shipping, couponCode: coupon,
        payment: { paymentMethod: pay.paymentMethod, cardNumber: pay.cardNumber, cardExpiry: pay.cardExpiry, cardCvv: pay.cardCvv, ecocashNumber: pay.ecocashNumber, forceOutcome: pay.forceOutcome || undefined }
      });
      router.push(`/order/${res.orderNumber}`);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) {
        const d = err.data as { orderNumber: string; reason: string };
        setFailure({ reason: d.reason, orderNumber: d.orderNumber });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        router.refresh();
      } else if (err instanceof ApiError) {
        setErrors(err.fields); setFormError(err.message);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else setFormError('Network error. Please try again.');
    } finally { setBusy(false); }
  }

  const err = (k: string) => errors[k] && <p className="field-error">{errors[k]}</p>;

  return (
    <form onSubmit={submit} noValidate className="mt-8 grid gap-8 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        {failure && (
          <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-950/60 p-4">
            <p className="flex items-center gap-2 font-semibold text-rose-200"><AlertTriangle className="h-5 w-5" /> Payment failed – you have not been charged</p>
            <p className="mt-1 text-sm text-rose-100">{failure.reason}</p>
            <p className="mt-2 text-xs text-rose-200/80">Your cart is safe. Change the payment details below and press “Pay” again, or <Link className="underline" href={`/order/${failure.orderNumber}`}>view order {failure.orderNumber}</Link>.</p>
          </div>
        )}
        {formError && !failure && <p role="alert" className="rounded-lg bg-rose-950 px-4 py-3 text-sm text-rose-200">{formError}</p>}

        <section className="card p-5">
          <h2 className="text-lg font-bold text-white">1. Customer details</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="customerName" className="label">Full name</label><input id="customerName" className="input" value={f.customerName} onChange={setField('customerName')} autoComplete="name" />{err('customerName')}</div>
            <div><label htmlFor="customerEmail" className="label">Email</label><input id="customerEmail" type="email" className="input" value={f.customerEmail} onChange={setField('customerEmail')} autoComplete="email" />{err('customerEmail')}</div>
            <div className="sm:col-span-2"><label htmlFor="customerPhone" className="label">Phone</label><input id="customerPhone" className="input" value={f.customerPhone} onChange={setField('customerPhone')} placeholder="+263 77 123 4567" autoComplete="tel" />{err('customerPhone')}</div>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="text-lg font-bold text-white">2. Delivery address</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><label htmlFor="street" className="label">Street address</label><input id="street" className="input" value={f.street} onChange={setField('street')} autoComplete="street-address" />{err('street')}</div>
            <div><label htmlFor="city" className="label">City</label><input id="city" className="input" value={f.city} onChange={setField('city')} />{err('city')}</div>
            <div><label htmlFor="postalCode" className="label">Postal code</label><input id="postalCode" className="input" value={f.postalCode} onChange={setField('postalCode')} autoComplete="postal-code" />{err('postalCode')}</div>
            <div className="sm:col-span-2"><label htmlFor="country" className="label">Country</label><input id="country" className="input" value={f.country} onChange={setField('country')} />{err('country')}</div>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="text-lg font-bold text-white">3. Payment</h2>
          <div className="mt-4"><PaymentFields value={pay} onChange={setPay} errors={errors} sandbox={sandbox} /></div>
        </section>
      </div>

      <aside className="card h-fit space-y-4 p-5 lg:sticky lg:top-24">
        <h2 className="text-lg font-bold text-white">Your order</h2>
        <ul className="space-y-3">
          {lines.map(l => (
            <li key={l.productId} className="flex gap-3 text-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={l.image} alt="" className="h-12 w-16 rounded object-cover" />
              <div className="flex-1"><p className="line-clamp-1 font-medium text-white">{l.name}</p><p className="text-xs text-zinc-400">Qty {l.quantity} · Size {l.size}</p></div>
              <span className="font-mono text-zinc-200">{money(l.price * l.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="grid grid-cols-2 gap-2">
          {(['standard', 'express'] as const).map(m => (
            <label key={m} className={`cursor-pointer rounded-lg border p-2 text-center text-xs ${shipping === m ? 'border-amber-500 bg-amber-500/10 text-white' : 'border-zinc-700 text-zinc-300'}`}>
              <input type="radio" className="sr-only" name="shipping" checked={shipping === m} onChange={() => setShipping(m)} /><span className="font-semibold capitalize">{m}</span>
            </label>
          ))}
        </div>
        <div><label htmlFor="couponCode" className="label">Coupon</label><input id="couponCode" className="input font-mono uppercase" value={coupon} onChange={e => setCoupon(e.target.value)} placeholder="optional" />{err('couponCode')}</div>
        <dl className="space-y-2 border-t border-zinc-800 pt-4 text-sm">
          <div className="flex justify-between text-zinc-300"><dt>Subtotal</dt><dd className="font-mono">{money(t.subtotal)}</dd></div>
          <div className="flex justify-between text-zinc-300"><dt>Shipping</dt><dd className="font-mono">{t.shippingFee === 0 ? 'FREE' : money(t.shippingFee)}</dd></div>
          {t.discount > 0 && <div className="flex justify-between text-emerald-400"><dt>Discount</dt><dd className="font-mono">−{money(t.discount)}</dd></div>}
          <div className="flex justify-between border-t border-zinc-800 pt-3 text-base font-bold text-white"><dt>Total</dt><dd className="font-mono">{money(t.total)}</dd></div>
        </dl>
        <button disabled={busy} className="btn btn-primary w-full">{busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Authorising…</> : `Pay ${money(t.total)}`}</button>
        <p className="flex items-center justify-center gap-1 text-center text-xs text-zinc-500"><ShieldCheck className="h-3.5 w-3.5" /> Simulated payment – nothing is charged</p>
      </aside>
    </form>
  );
}
