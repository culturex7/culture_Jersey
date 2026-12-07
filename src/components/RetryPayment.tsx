'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api-client';
import PaymentFields, { initialPayment, type PaymentState } from './PaymentFields';

export default function RetryPayment({ orderNumber, sandbox }: { orderNumber: string; sandbox: boolean }) {
  const router = useRouter();
  const [pay, setPay] = useState<PaymentState>(initialPayment);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErrors({}); setMessage('');
    try {
      await api(`/api/orders/${orderNumber}/pay`, 'POST', {
        payment: { paymentMethod: pay.paymentMethod, cardNumber: pay.cardNumber, cardExpiry: pay.cardExpiry, cardCvv: pay.cardCvv, ecocashNumber: pay.ecocashNumber, forceOutcome: pay.forceOutcome || undefined }
      });
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields);
        setMessage(err.status === 402 ? `Payment failed again: ${(err.data as { reason: string }).reason}` : err.message);
        if (err.status === 402) router.refresh();
      } else setMessage('Network error. Please try again.');
    } finally { setBusy(false); }
  }

  return (
    <form onSubmit={submit} noValidate className="card mt-6 space-y-4 p-5">
      <h2 className="text-lg font-bold text-white">Try payment again</h2>
      {message && <p role="alert" className="rounded-lg bg-rose-950 px-4 py-3 text-sm text-rose-200">{message}</p>}
      <PaymentFields value={pay} onChange={setPay} errors={errors} sandbox={sandbox} />
      <button disabled={busy} className="btn btn-primary">{busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Authorising…</> : 'Pay now'}</button>
    </form>
  );
}
