import Link from 'next/link';
export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-5xl font-black text-white">404</h1>
      <p className="mt-3 text-zinc-400">That page isn’t in the archive.</p>
      <Link href="/shop" className="btn btn-primary mt-6">Back to the shop</Link>
    </div>
  );
}
