const STYLES: Record<string, string> = {
  PENDING: 'bg-zinc-700/50 text-zinc-200', PROCESSING: 'bg-sky-500/15 text-sky-300', SHIPPED: 'bg-indigo-500/15 text-indigo-300',
  DELIVERED: 'bg-emerald-500/15 text-emerald-300', CANCELLED: 'bg-rose-500/15 text-rose-300',
  PAID: 'bg-emerald-500/15 text-emerald-300', FAILED: 'bg-rose-500/15 text-rose-300',
  SUCCESS: 'bg-emerald-500/15 text-emerald-300', DECLINED: 'bg-rose-500/15 text-rose-300', TIMEOUT: 'bg-amber-500/15 text-amber-300'
};
export default function StatusBadge({ value }: { value: string }) {
  return <span className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${STYLES[value] ?? 'bg-zinc-700 text-zinc-200'}`}>{value}</span>;
}
