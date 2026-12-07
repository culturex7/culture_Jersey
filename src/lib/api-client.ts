'use client';

/** Reads the CSRF token the middleware stored in a cookie and echoes it back in a header (double-submit). */
function csrfToken(): string {
  const m = document.cookie.match(/(?:^|; )cj_csrf=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : '';
}

export class ApiError extends Error {
  constructor(message: string, public status: number, public fields: Record<string, string> = {}, public data?: unknown) {
    super(message);
  }
}

export async function api<T = unknown>(url: string, method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken() },
    body: body === undefined ? undefined : JSON.stringify(body),
    credentials: 'same-origin'
  });
  let data: unknown = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    const d = (data ?? {}) as { error?: string; fields?: Record<string, string> };
    throw new ApiError(d.error ?? 'Request failed', res.status, d.fields ?? {}, data);
  }
  return data as T;
}
