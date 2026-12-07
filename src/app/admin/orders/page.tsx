import Link from 'next/link';
import { listAllOrders } from '@/lib/queries';
import { dateOnly, money } from '@/lib/format';
import { ORDER_STATUSES } from '@/lib/types';
import StatusBadge from '@/components/StatusBadge';
import OrderStatusSelect from '@/components/OrderStatusSelect';

export const metadata = { title: 'Manage orders' };

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const filter = ORDER_STATUSES.find(s => s === status);
  const orders = await listAllOrders(filter);
  return (
    <div>
      <h1 className="text-3xl font-black text-white">Orders</h1>
      <nav aria-label="Order filter" className="mt-4 flex flex-wrap gap-2 text-sm">
        <Link href="/admin/orders" className={`rounded-lg border px-3 py-1 ${!filter ? 'border-amber-500 text-amber-300' : 'border-zinc-700 text-zinc-300'}`}>All</Link>
        {ORDER_STATUSES.map(s => <Link key={s} href={`/admin/orders?status=${s}`} className={`rounded-lg border px-3 py-1 ${filter === s ? 'border-amber-500 text-amber-300' : 'border-zinc-700 text-zinc-300'}`}>{s}</Link>)}
      </nav>
      <div className="card mt-6 overflow-x-auto"><table className="w-full text-sm">
        <thead><tr className="border-b border-zinc-800 text-left text-xs text-zinc-400"><th className="p-3">Order</th><th>Customer</th><th>Date</th><th className="text-right">Total</th><th>Payment</th><th className="p-3">Status</th></tr></thead>
        <tbody>{orders.map(o => (
          <tr key={o.id} className="border-b border-zinc-800/60 align-top">
            <td className="p-3"><Link href={`/order/${o.orderNumber}`} className="font-mono text-white hover:text-amber-400">{o.orderNumber}</Link><p className="text-xs text-zinc-500">{o.items.length} item(s)</p></td>
            <td><p className="text-zinc-200">{o.customerName}</p><p className="text-xs text-zinc-500">{o.customerEmail}</p></td>
            <td className="text-zinc-400">{dateOnly(o.createdAt)}</td><td className="text-right font-mono">{money(o.total)}</td>
            <td><StatusBadge value={o.paymentStatus} /></td><td className="p-3"><OrderStatusSelect orderId={o.id} status={o.status} /></td>
          </tr>))}
          {orders.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-zinc-400">No orders found.</td></tr>}</tbody></table></div>
    </div>
  );
}
