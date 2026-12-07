import Link from 'next/link';
import { LayoutDashboard, Package, Tags, ClipboardList } from 'lucide-react';
import { requireAdminPage } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdminPage(); // 2nd layer of protection (the 1st is middleware)
  const links = [
    { href: '/admin', label: 'Dashboard', Icon: LayoutDashboard },
    { href: '/admin/products', label: 'Products', Icon: Package },
    { href: '/admin/categories', label: 'Categories', Icon: Tags },
    { href: '/admin/orders', label: 'Orders', Icon: ClipboardList }
  ];
  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[220px_1fr] lg:px-8">
      <aside className="lg:sticky lg:top-24 lg:h-fit">
        <p className="text-xs text-zinc-500">Signed in as</p>
        <p className="mb-4 text-sm font-semibold text-amber-400">{admin.name}</p>
        <nav aria-label="Admin" className="flex gap-2 overflow-x-auto lg:flex-col">
          {links.map(({ href, label, Icon }) => (
            <Link key={href} href={href} className="flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white"><Icon className="h-4 w-4 text-amber-400" /> {label}</Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
