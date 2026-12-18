import { NextRequest, NextResponse } from 'next/server';
import { AUTH_COOKIE } from '@/lib/auth-server';
export async function POST(request: NextRequest) {
  const { email, password } = await request.json().catch(() => ({}));
  if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email) || typeof password !== 'string' || password.length < 8 || password.length > 30) return NextResponse.json({ error: 'Enter a valid email and a password between 8 and 30 characters.' }, { status: 400 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL; const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.json({ error: 'Authentication is not configured. Add the Supabase project URL and anon key.' }, { status: 503 });
  const upstream = await fetch(`${url.replace(/\/$/, '')}/auth/v1/signup`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: key }, body: JSON.stringify({ email: email.trim(), password }), cache: 'no-store' });
  const payload = await upstream.json().catch(() => ({}));
  if (!upstream.ok) return NextResponse.json({ error: payload.msg || payload.message || 'Registration failed. Please try again.' }, { status: upstream.status });
  const response = NextResponse.json({ confirmationRequired: !payload.access_token, message: payload.access_token ? 'Account created. You can now open your workspace.' : 'Account created. Check your email to confirm your address before signing in.' });
  if (payload.access_token && payload.user?.id) {
    response.cookies.set(AUTH_COOKIE, payload.access_token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: Number(payload.expires_in) || 3600 });
    if (payload.refresh_token) response.cookies.set('linko_refresh_token', payload.refresh_token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 });
  }
  return response;
}
