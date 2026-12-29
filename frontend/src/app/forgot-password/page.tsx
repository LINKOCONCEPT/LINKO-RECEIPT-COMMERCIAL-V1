'use client';
import { useState } from 'react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: any) {
    e.preventDefault();
    setLoading(true); setMessage('');
    try {
      const api = process.env.NEXT_PUBLIC_API_URL || '';
      const res = await fetch(`${api}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await res.json().catch(() => ({}));
      setMessage(res.ok ? 'If that email exists, a reset link has been sent.' : (data.error || 'Could not send reset email'));
    } catch {
      setMessage('Network error. Please try again.');
    } finally { setLoading(false); }
  }

  return (
    <div className="mx-auto max-w-md p-6">
      <h1 className="text-2xl font-semibold mb-2">Forgot password</h1>
      <p className="text-sm text-slate-600 mb-4">Enter your email to receive a reset link.</p>
      <form onSubmit={submit} className="space-y-3">
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com" className="w-full rounded border px-3 py-2" />
        <button disabled={loading} className="w-full rounded bg-slate-900 px-3 py-2 text-white disabled:opacity-50">
          {loading ? 'Sending...' : 'Send reset link'}
        </button>
      </form>
      {message && <p className="mt-3 text-sm">{message}</p>}
      <a href="/login" className="mt-4 inline-block text-sm underline">Back to login</a>
    </div>
  );
}
