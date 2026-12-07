/** Only allow same-site relative redirects (prevents open-redirect attacks via ?next=). */
export function safeNext(value: string | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/';
  return value;
}
