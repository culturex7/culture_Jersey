import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireUserPage } from '@/lib/auth';
import { listOrdersForUser } from '@/lib/queries';
import { dateOnly, money } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'My account' };

export default async function Account() {
  const user = await requireUserPage('/account');
  if (user.role === 'ADMIN') redirect('/admin');
  const orders = await listOrdersForUser(user.id);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-4xl font-black text-white">My account</h1>
      <div className="card mt-6 grid gap-4 p-5 text-sm sm:grid-cols-3">
        <div><p className="label">Name</p><p className="text-white">{user.name}</p></div>
        <div><p className="label">Email</p><p className="text-white">{user.email}</p></div>
        <div><p className="label">Member since</p><p className="text-white">{dateOnly(user.createdAt)}</p></div>
      </div>

      <h2 className="mt-10 text-2xl font-bold text-white">Order history</h2>
      {orders.length === 0 ? (
        <div className="card mt-4 p-10 text-center"><p className="text-zinc-300">You haven’t placed any orders yet.</p><Link href="/shop" className="btn btn-primary mt-4">Start shopping</Link></div>
      ) : (
        <div className="mt-4 space-y-3">{orders.map(o => (
          <Link key={o.id} href={`/order/${o.orderNumber}`} className="card flex flex-wrap items-center justify-between gap-3 p-4 transition hover:border-amber-500/50">
            <div><p className="font-mono text-sm font-semibold text-white">{o.orderNumber}</p><p className="text-xs text-zinc-400">{dateOnly(o.createdAt)} · {o.items.length} item{o.items.length === 1 ? '' : 's'} · {o.items[0]?.productName}{o.items.length > 1 ? ` +${o.items.length - 1}` : ''}</p></div>
            <div className="flex items-center gap-3"><StatusBadge value={o.status} /><StatusBadge value={o.paymentStatus} /><span className="font-mono font-bold text-white">{money(o.total)}</span></div>
          </Link>))}</div>
      )}
    </div>
  );
}
