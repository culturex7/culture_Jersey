'use client';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { api } from '@/lib/api-client';

export default function LogoutButton() {
  const router = useRouter();
  return (
    <button
      className="btn btn-outline !px-3 !py-2 text-xs"
      aria-label="Sign out"
      onClick={async () => {
        await api('/api/auth/logout', 'POST');
        router.push('/');
        router.refresh();
      }}
    >
      <LogOut className="h-4 w-4" />
    </button>
  );
}
