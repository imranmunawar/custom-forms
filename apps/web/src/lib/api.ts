const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';

const DEV_HEADERS: Record<string, string> = {
  'x-user-id': '00000000-0000-4000-8000-000000000001',
  'x-tenant-id': '00000000-0000-4000-8000-000000000010',
  'x-user-roles': 'tenant_admin,form_designer',
  'content-type': 'application/json',
};

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { ...DEV_HEADERS, ...(init?.headers ?? {}) },
    cache: 'no-store',
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message =
      typeof body.message === 'string'
        ? body.message
        : Array.isArray(body.message)
          ? body.message.join(', ')
          : `API error ${res.status}`;
    throw new ApiError(message, res.status);
  }
  return res.json() as Promise<T>;
}