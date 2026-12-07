import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireUserPage } from '@/lib/auth';
import { getCartLines } from '@/lib/cart';
import CheckoutForm from '@/components/CheckoutForm';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Checkout' };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ ship?: string; coupon?: string }> }) {
  const sp = await searchParams;
  const user = await requireUserPage('/checkout');
  if (user.role === 'ADMIN') redirect('/admin');
  const lines = await getCartLines({ userId: user.id, sessionId: null });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-4xl font-black text-white">Checkout</h1>
      {lines.length === 0 ? (
        <div className="card mt-8 p-12 text-center"><p className="text-lg font-semibold text-white">Your cart is empty</p><Link href="/shop" className="btn btn-primary mt-5">Browse the archive</Link></div>
      ) : (
        <CheckoutForm
          lines={lines}
          initialShipping={sp.ship === 'express' ? 'express' : 'standard'}
          initialCoupon={(sp.coupon ?? '').slice(0, 30)}
          sandbox={process.env.PAYMENT_SANDBOX === 'true' && process.env.NODE_ENV !== 'production'}
          user={{ name: user.name, email: user.email, phone: user.phone }}
        />
      )}
    </div>
  );
}
