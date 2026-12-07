import Link from 'next/link';
import { adminStats, listAllOrders, recentAudit } from '@/lib/queries';
import { dateTime, money } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';

export const metadata = { title: 'Admin dashboard' };

export default async function AdminHome() {
  const [s, orders, logs] = await Promise.all([adminStats(), listAllOrders(), recentAudit(8)]);
  const cards = [
    { l: 'Revenue (paid)', v: money(s.revenue) }, { l: 'Orders', v: `${s.orders} (${s.open_orders} open)` },
    { l: 'Products', v: `${s.products} (${s.sold_out} sold out)` }, { l: 'Customers', v: String(s.customers) },
    { l: 'Categories', v: String(s.categories) }, { l: 'Failed payments', v: String(s.failed_payments) }
  ];
  return (
    <div>
      <h1 className="text-3xl font-black text-white">Dashboard</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(c => <div key={c.l} className="card p-5"><p className="text-xs text-zinc-400">{c.l}</p><p className="mt-1 font-mono text-2xl font-bold text-white">{c.v}</p></div>)}
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-2">
        <section className="card p-5"><div className="flex justify-between"><h2 className="font-bold text-white">Latest orders</h2><Link href="/admin/orders" className="text-xs text-amber-400">Manage</Link></div>
          <ul className="mt-3 divide-y divide-zinc-800 text-sm">{orders.slice(0, 6).map(o => (
            <li key={o.id} className="flex items-center justify-between gap-2 py-2"><Link href={`/order/${o.orderNumber}`} className="font-mono text-zinc-200 hover:text-amber-400">{o.orderNumber}</Link><span className="flex items-center gap-2"><StatusBadge value={o.status} /><span className="font-mono text-zinc-300">{money(o.total)}</span></span></li>))}</ul></section>
        <section className="card p-5"><h2 className="font-bold text-white">Audit log</h2>
          <ul className="mt-3 divide-y divide-zinc-800 text-xs">{logs.map(l => (
            <li key={l.id} className="py-2"><span className="font-mono text-amber-400">{l.action}</span> <span className="text-zinc-400">· {l.by}</span><p className="text-zinc-300">{l.details}</p><p className="text-zinc-500">{dateTime(l.at)}</p></li>))}</ul></section>
      </div>
    </div>
  );
}
