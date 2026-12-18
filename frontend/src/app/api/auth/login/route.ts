import { NextRequest, NextResponse } from 'next/server';
import { AUTH_COOKIE } from '@/lib/auth-server';
export async function POST(request: NextRequest) {
  const { email, password } = await request.json().catch(() => ({}));
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) return NextResponse.json({ error: 'Enter your email and password.' }, { status: 400 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL; const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.json({ error: 'Authentication is not configured. Add the Supabase project URL and anon key before using sign-in.' }, { status: 503 });
  const upstream = await fetch(`${url.replace(/\/$/, '')}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: key }, body: JSON.stringify({ email: email.trim(), password }), cache: 'no-store' });
  const payload = await upstream.json().catch(() => ({}));
  if (!upstream.ok || !payload.access_token || !payload.user?.id) return NextResponse.json({ error: payload.msg || payload.message || payload.error_description || 'Sign-in failed. Check your details and try again.' }, { status: upstream.status || 401 });
  const response = NextResponse.json({ user: { id: payload.user.id, email: payload.user.email } });
  response.cookies.set(AUTH_COOKIE, payload.access_token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: Number(payload.expires_in) || 3600 });
  response.cookies.set('linko_refresh_token', payload.refresh_token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 });
  return response;
}
