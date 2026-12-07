'use client';
import { CreditCard, Smartphone, Building2, FlaskConical } from 'lucide-react';

export interface PaymentState {
  paymentMethod: 'CARD' | 'ECOCASH' | 'TRANSFER';
  cardNumber: string; cardExpiry: string; cardCvv: string; ecocashNumber: string;
  forceOutcome: '' | 'SUCCESS' | 'FAILURE';
}
export const initialPayment: PaymentState = {
  paymentMethod: 'CARD', cardNumber: '4242 4242 4242 4242', cardExpiry: '12/30', cardCvv: '123', ecocashNumber: '0771234567', forceOutcome: ''
};

export default function PaymentFields({ value, onChange, errors, sandbox }: {
  value: PaymentState; onChange: (v: PaymentState) => void; errors: Record<string, string>; sandbox: boolean;
}) {
  const set = <K extends keyof PaymentState>(k: K, v: PaymentState[K]) => onChange({ ...value, [k]: v });
  const methods = [
    { id: 'CARD', label: 'Card', sub: 'Visa / Mastercard', Icon: CreditCard },
    { id: 'ECOCASH', label: 'EcoCash', sub: 'Mobile money', Icon: Smartphone },
    { id: 'TRANSFER', label: 'Bank transfer', sub: 'Simulated', Icon: Building2 }
  ] as const;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Payment method">
        {methods.map(({ id, label, sub, Icon }) => (
          <label key={id} className={`cursor-pointer rounded-lg border p-3 text-center ${value.paymentMethod === id ? 'border-amber-500 bg-amber-500/10' : 'border-zinc-700 hover:border-zinc-500'}`}>
            <input type="radio" className="sr-only" name="pm" checked={value.paymentMethod === id} onChange={() => set('paymentMethod', id)} />
            <Icon className="mx-auto h-5 w-5 text-amber-400" /><span className="mt-1 block text-sm font-semibold text-white">{label}</span><span className="text-[11px] text-zinc-400">{sub}</span>
          </label>
        ))}
      </div>

      {value.paymentMethod === 'CARD' && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-3"><label htmlFor="cardNumber" className="label">Card number</label>
            <input id="cardNumber" inputMode="numeric" autoComplete="off" value={value.cardNumber} onChange={e => set('cardNumber', e.target.value)} className="input font-mono" />
            {errors['payment.cardNumber'] && <p className="field-error">{errors['payment.cardNumber']}</p>}</div>
          <div><label htmlFor="cardExpiry" className="label">Expiry (MM/YY)</label>
            <input id="cardExpiry" autoComplete="off" value={value.cardExpiry} onChange={e => set('cardExpiry', e.target.value)} className="input font-mono" />
            {errors['payment.cardExpiry'] && <p className="field-error">{errors['payment.cardExpiry']}</p>}</div>
          <div><label htmlFor="cardCvv" className="label">CVV</label>
            <input id="cardCvv" inputMode="numeric" autoComplete="off" value={value.cardCvv} onChange={e => set('cardCvv', e.target.value)} className="input font-mono" />
            {errors['payment.cardCvv'] && <p className="field-error">{errors['payment.cardCvv']}</p>}</div>
        </div>
      )}
      {value.paymentMethod === 'ECOCASH' && (
        <div><label htmlFor="eco" className="label">EcoCash number</label>
          <input id="eco" inputMode="tel" value={value.ecocashNumber} onChange={e => set('ecocashNumber', e.target.value)} className="input font-mono" />
          {errors['payment.ecocashNumber'] && <p className="field-error">{errors['payment.ecocashNumber']}</p>}
          <p className="mt-1 text-xs text-zinc-500">A USSD prompt is simulated. Numbers ending in 000 simulate a cancelled PIN prompt.</p></div>
      )}
      {value.paymentMethod === 'TRANSFER' && <p className="rounded-lg bg-zinc-800/60 p-3 text-sm text-zinc-300">Bank transfer is simulated – the payment is confirmed instantly for demonstration.</p>}

      {/* Payment simulation helper (assignment requirement 6) */}
      <div className="rounded-xl border border-dashed border-amber-500/40 bg-amber-500/5 p-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-amber-300"><FlaskConical className="h-4 w-4" /> Payment simulator (no real money)</p>
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          <button type="button" className="btn btn-outline !py-1.5 !text-xs" onClick={() => onChange({ ...value, paymentMethod: 'CARD', cardNumber: '4242 4242 4242 4242', cardExpiry: '12/30', cardCvv: '123', forceOutcome: '' })}>Fill SUCCESS card (…4242)</button>
          <button type="button" className="btn btn-outline !py-1.5 !text-xs" onClick={() => onChange({ ...value, paymentMethod: 'CARD', cardNumber: '4000 0000 0000 9999', cardExpiry: '12/30', cardCvv: '123', forceOutcome: '' })}>Fill DECLINED card (…9999)</button>
          <button type="button" className="btn btn-outline !py-1.5 !text-xs" onClick={() => onChange({ ...value, paymentMethod: 'CARD', cardNumber: '4000 0000 0000 0504', cardExpiry: '12/30', cardCvv: '123', forceOutcome: '' })}>Fill TIMEOUT card (…0504)</button>
        </div>
        {sandbox && (
          <div className="mt-3 flex items-center gap-2 text-xs text-zinc-300">
            <label htmlFor="force">Force outcome:</label>
            <select id="force" value={value.forceOutcome} onChange={e => set('forceOutcome', e.target.value as PaymentState['forceOutcome'])} className="input !w-auto !py-1">
              <option value="">Decide from card/number</option><option value="SUCCESS">Always succeed</option><option value="FAILURE">Always fail</option>
            </select>
          </div>
        )}
      </div>
    </div>
  );
}
