'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api-client';
import { ORDER_STATUSES } from '@/lib/types';

export default function OrderStatusSelect({ orderId, status }: { orderId: string; status: string }) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function change(next: string) {
    setBusy(true); setError('');
    try { await api(`/api/admin/orders/${orderId}`, 'PATCH', { status: next }); router.refresh(); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Update failed'); }
    finally { setBusy(false); }
  }
  return (
    <div>
      <select aria-label="Order status" disabled={busy} value={status} onChange={e => change(e.target.value)} className="input !w-auto !py-1 text-xs">
        {ORDER_STATUSES.map(s => <option key={s}>{s}</option>)}
      </select>
      {error && <p role="alert" className="field-error max-w-[200px]">{error}</p>}
    </div>
  );
}
