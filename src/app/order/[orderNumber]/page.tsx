import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CheckCircle2, XCircle } from 'lucide-react';
import { requireUserPage } from '@/lib/auth';
import { getOrderByNumber, listPaymentsForOrder } from '@/lib/queries';
import { dateTime, money } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';
import RetryPayment from '@/components/RetryPayment';
import PrintButton from '@/components/PrintButton';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Order details' };

export default async function OrderPage({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;
  const user = await requireUserPage(`/order/${orderNumber}`);
  // Customers can only open their own orders (admins may open any) - prevents IDOR.
  const order = await getOrderByNumber(orderNumber, user.role === 'ADMIN' ? null : user.id);
  if (!order) notFound();
  const payments = await listPaymentsForOrder(order.id);
  const paid = order.paymentStatus === 'PAID';
  const needsPayment = order.status === 'PENDING' && order.paymentStatus !== 'PAID' && order.customerId === user.id;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className={`flex items-start gap-4 rounded-2xl border p-6 ${paid ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-rose-500/30 bg-rose-500/5'}`}>
        {paid ? <CheckCircle2 className="h-8 w-8 shrink-0 text-emerald-400" /> : <XCircle className="h-8 w-8 shrink-0 text-rose-400" />}
        <div>
          <h1 className="text-2xl font-black text-white">{paid ? 'Thank you – payment received' : 'Payment not completed'}</h1>
          <p className="mt-1 text-sm text-zinc-300">Order <span className="font-mono font-semibold text-white">{order.orderNumber}</span> · placed {dateTime(order.createdAt)}</p>
          {order.failureReason && !paid && <p className="mt-2 text-sm text-rose-300">{order.failureReason}</p>}
          {paid && <p className="mt-2 text-sm text-zinc-400">Transaction <span className="font-mono">{order.transactionId}</span></p>}
        </div>
      </div>

      {needsPayment && <RetryPayment orderNumber={order.orderNumber} sandbox={process.env.PAYMENT_SANDBOX === 'true' && process.env.NODE_ENV !== 'production'} />}

      <section className="card mt-6 p-6" aria-label="Invoice">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><h2 className="text-lg font-bold text-white">Invoice</h2><p className="text-xs text-zinc-400">Cultures Vintage Jersey Shop · Chinhoyi, Zimbabwe</p></div>
          <div className="flex items-center gap-2"><StatusBadge value={order.status} /><StatusBadge value={order.paymentStatus} /></div>
        </div>

        <div className="mt-6 grid gap-6 text-sm sm:grid-cols-2">
          <div><p className="label">Bill to / Ship to</p>
            <p className="text-white">{order.customerName}</p><p className="text-zinc-400">{order.customerEmail} · {order.customerPhone}</p>
            <p className="text-zinc-400">{order.street}, {order.city}, {order.postalCode}, {order.country}</p></div>
          <div><p className="label">Payment</p><p className="text-white">{order.paymentMethod}</p><p className="text-zinc-400">Delivery: {order.shippingMethod}{order.couponCode ? ` · Coupon ${order.couponCode}` : ''}</p></div>
        </div>

        <div className="mt-6 overflow-x-auto"><table className="w-full text-sm">
          <thead><tr className="border-b border-zinc-800 text-left text-xs text-zinc-400"><th className="py-2">Item</th><th>Size</th><th className="text-right">Price</th><th className="text-right">Qty</th><th className="text-right">Total</th></tr></thead>
          <tbody>{order.items.map((i, n) => (
            <tr key={n} className="border-b border-zinc-800/60"><td className="py-3 text-white">{i.productName}<span className="block text-xs text-zinc-500">{i.team}</span></td><td>{i.size}</td>
              <td className="text-right font-mono">{money(i.unitPrice)}</td><td className="text-right font-mono">{i.quantity}</td><td className="text-right font-mono">{money(i.totalPrice)}</td></tr>))}</tbody>
        </table></div>

        <dl className="ml-auto mt-4 max-w-xs space-y-1.5 text-sm">
          <div className="flex justify-between text-zinc-300"><dt>Subtotal</dt><dd className="font-mono">{money(order.subtotal)}</dd></div>
          <div className="flex justify-between text-zinc-300"><dt>Shipping</dt><dd className="font-mono">{order.shippingFee === 0 ? 'FREE' : money(order.shippingFee)}</dd></div>
          {order.discount > 0 && <div className="flex justify-between text-emerald-400"><dt>Discount</dt><dd className="font-mono">−{money(order.discount)}</dd></div>}
          <div className="flex justify-between border-t border-zinc-700 pt-2 text-base font-bold text-white"><dt>Total</dt><dd className="font-mono">{money(order.total)}</dd></div>
        </dl>
      </section>

      <section className="card mt-6 p-6"><h2 className="text-lg font-bold text-white">Payment attempts</h2>
        <ul className="mt-3 divide-y divide-zinc-800 text-sm">{payments.map(p => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span><StatusBadge value={p.status} /> <span className="ml-2 text-zinc-300">{p.method}{p.cardLast4 ? ` ••${p.cardLast4}` : ''}</span>{p.failureReason && <span className="block text-xs text-rose-300">{p.failureReason}</span>}</span>
            <span className="font-mono text-zinc-400">{money(p.amount)} · {dateTime(p.createdAt)}</span></li>))}</ul></section>

      <div className="mt-6 flex flex-wrap gap-3 print:hidden"><PrintButton /><Link href="/account" className="btn btn-outline">Order history</Link><Link href="/shop" className="btn btn-primary">Continue shopping</Link></div>
    </div>
  );
}
