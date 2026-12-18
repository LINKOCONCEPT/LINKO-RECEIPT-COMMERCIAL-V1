import { NextRequest, NextResponse } from 'next/server';
export async function POST(request: NextRequest) {
  const { email } = await request.json().catch(() => ({}));
  if (typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL; const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.json({ error: 'Password recovery is not configured.' }, { status: 503 });
  const redirectTo = `${request.nextUrl.origin}/login?recovery=sent`;
  const upstream = await fetch(`${url.replace(/\/$/, '')}/auth/v1/recover?redirect_to=${encodeURIComponent(redirectTo)}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: key }, body: JSON.stringify({ email: email.trim() }), cache: 'no-store' });
  if (!upstream.ok) { const payload = await upstream.json().catch(() => ({})); return NextResponse.json({ error: payload.msg || 'Unable to send recovery email.' }, { status: upstream.status }); }
  return NextResponse.json({ message: 'If the account exists, a password recovery email has been sent.' });
}
