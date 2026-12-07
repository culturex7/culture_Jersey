import Link from 'next/link';
import { ShoppingBag, User as UserIcon, ShieldCheck } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { cartTotals, getCartLines, resolveCartOwner } from '@/lib/cart';
import LogoutButton from './LogoutButton';

export default async function Navbar() {
  const user = await getCurrentUser();
  const { count } = cartTotals(await getCartLines(await resolveCartOwner()));

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2 text-xl font-extrabold uppercase tracking-widest text-white hover:text-amber-400">
          Cultures <span className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs font-semibold tracking-normal text-amber-500">Vintage</span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-6 text-sm font-medium text-zinc-300 md:flex">
          <Link href="/" className="hover:text-white">Home</Link>
          <Link href="/shop" className="hover:text-white">Shop</Link>
          <Link href="/shop?grail=1" className="hover:text-white">Grail Archive</Link>
          {user && user.role === 'CUSTOMER' && <Link href="/account" className="hover:text-white">My Orders</Link>}
          {user?.role === 'ADMIN' && (
            <Link href="/admin" className="flex items-center gap-1 text-amber-400 hover:text-amber-300">
              <ShieldCheck className="h-4 w-4" /> Admin
            </Link>
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <Link href="/cart" aria-label={`Shopping cart, ${count} items`} className="btn btn-outline relative !px-3 !py-2">
            <ShoppingBag className="h-4 w-4" />
            {count > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1 text-[11px] font-bold text-zinc-950">{count}</span>
            )}
          </Link>
          {user ? (
            <>
              <Link href={user.role === 'ADMIN' ? '/admin' : '/account'} className="btn btn-outline !px-3 !py-2 text-xs">
                <UserIcon className="h-4 w-4" />
                <span className="hidden max-w-[110px] truncate sm:inline">{user.name}</span>
              </Link>
              <LogoutButton />
            </>
          ) : (
            <>
              <Link href="/login" className="btn btn-outline !px-3 !py-2 text-xs">Sign in</Link>
              <Link href="/register" className="btn btn-primary !px-3 !py-2 text-xs">Register</Link>
            </>
          )}
        </div>
      </div>
      <nav aria-label="Mobile" className="flex gap-5 overflow-x-auto border-t border-zinc-900 px-4 py-2 text-xs font-medium text-zinc-300 md:hidden">
        <Link href="/">Home</Link><Link href="/shop">Shop</Link><Link href="/shop?grail=1">Grail Archive</Link>
        {user?.role === 'CUSTOMER' && <Link href="/account">My Orders</Link>}
        {user?.role === 'ADMIN' && <Link href="/admin" className="text-amber-400">Admin</Link>}
      </nav>
    </header>
  );
}
