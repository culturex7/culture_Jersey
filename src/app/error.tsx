'use client';
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-black text-white">Something went wrong</h1>
      <p className="mt-3 text-zinc-400">We couldn’t load this page. Check that PostgreSQL is running and try again.</p>
      <button onClick={reset} className="btn btn-primary mt-6">Try again</button>
    </div>
  );
}
