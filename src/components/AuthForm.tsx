'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api-client';

export default function AuthForm({ mode, next }: { mode: 'login' | 'register'; next: string }) {
  const router = useRouter();
  const [v, setV] = useState({ name: '', email: '', phone: '', password: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErrors({}); setMessage('');
    try {
      const res = await api<{ user: { role: string } }>(`/api/auth/${mode}`, 'POST',
        mode === 'login' ? { email: v.email, password: v.password } : v);
      router.push(res.user.role === 'ADMIN' && next === '/' ? '/admin' : next);
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) { setErrors(err.fields); setMessage(err.message); } else setMessage('Network error. Please try again.');
    } finally { setBusy(false); }
  }
  const err = (k: string) => errors[k] && <p className="field-error">{errors[k]}</p>;

  return (
    <form onSubmit={submit} noValidate className="card mx-auto mt-8 max-w-md space-y-4 p-6">
      {message && <p role="alert" className="rounded-lg bg-rose-950 px-4 py-3 text-sm text-rose-200">{message}</p>}
      {mode === 'register' && <div><label htmlFor="name" className="label">Full name</label><input id="name" className="input" value={v.name} onChange={set('name')} autoComplete="name" />{err('name')}</div>}
      <div><label htmlFor="email" className="label">Email</label><input id="email" type="email" className="input" value={v.email} onChange={set('email')} autoComplete="email" />{err('email')}</div>
      {mode === 'register' && <div><label htmlFor="phone" className="label">Phone (optional)</label><input id="phone" className="input" value={v.phone} onChange={set('phone')} autoComplete="tel" /></div>}
      <div><label htmlFor="password" className="label">Password</label><input id="password" type="password" className="input" value={v.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        {err('password')}{mode === 'register' && <p className="mt-1 text-xs text-zinc-500">At least 8 characters, with a letter and a number.</p>}</div>
      <button disabled={busy} className="btn btn-primary w-full">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === 'login' ? 'Sign in' : 'Create account'}</button>
      <p className="text-center text-sm text-zinc-400">
        {mode === 'login' ? <>New here? <Link className="text-amber-400" href="/register">Create an account</Link></> : <>Already registered? <Link className="text-amber-400" href="/login">Sign in</Link></>}
      </p>
    </form>
  );
}
