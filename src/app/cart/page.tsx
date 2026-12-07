import { getCurrentUser } from '@/lib/auth';
import { getCartLines, resolveCartOwner } from '@/lib/cart';
import CartView from '@/components/CartView';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Your cart' };

export default async function CartPage() {
  const [user, lines] = await Promise.all([getCurrentUser(), resolveCartOwner().then(getCartLines)]);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-4xl font-black text-white">Shopping cart</h1>
      <CartView initial={lines} signedIn={!!user} />
    </div>
  );
}
