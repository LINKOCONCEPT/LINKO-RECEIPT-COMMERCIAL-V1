import { cookies } from 'next/headers';

const COOKIE = 'linko_access_token';
export async function getAuthenticatedUser() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  try {
    const response = await fetch(`${url.replace(/\/$/, '')}/auth/v1/user`, {
      headers: { apikey: key, Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!response.ok) return null;
    const user = await response.json();
    return typeof user.id === 'string' ? { id: user.id, email: user.email as string | undefined } : null;
  } catch { return null; }
}
export const AUTH_COOKIE = COOKIE;
