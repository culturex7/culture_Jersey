import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-zinc-800 bg-zinc-950">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3 lg:px-8">
        <div>
          <p className="text-lg font-extrabold uppercase tracking-widest text-white">Cultures Vintage</p>
          <p className="mt-2 max-w-xs text-sm text-zinc-400">Authenticated vintage sports jerseys, 1980–2005. Every shirt carries a Certificate of Authenticity.</p>
        </div>
        <div className="text-sm">
          <p className="mb-2 font-semibold text-zinc-200">Shop</p>
          <ul className="space-y-1 text-zinc-400">
            <li><Link className="hover:text-white" href="/shop">All jerseys</Link></li>
            <li><Link className="hover:text-white" href="/shop?category=football">Football</Link></li>
            <li><Link className="hover:text-white" href="/shop?category=basketball">Basketball</Link></li>
            <li><Link className="hover:text-white" href="/shop?grail=1">Grail archive</Link></li>
          </ul>
        </div>
        <div className="text-sm text-zinc-400">
          <p className="mb-2 font-semibold text-zinc-200">CUIT216 – Assignment 2</p>
          <p>Chinhoyi University of Technology</p>
          <p>Tafadzwa Madabu D · C25165052E</p>
          <p className="mt-2 text-xs text-zinc-500">Payments are simulated. No real money or card data is processed.</p>
        </div>
      </div>
    </footer>
  );
}
