'use client';
import { useEffect, useState } from 'react';

export default function ResetPasswordPage() {
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('token') || '';
    setToken(t);
  }, []);

  async function submit(e: any) {
    e.preventDefault();
    if (password.length < 8) { setMessage('Password must be at least 8 characters.'); return; }
    if (password !== confirm) { setMessage('Passwords do not match.'); return; }
    setLoading(true); setMessage('');
    try {
      const api = process.env.NEXT_PUBLIC_API_URL || '';
      const res = await fetch(`${api}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password })
      });
      const data = await res.json().catch(() => ({}));
      setMessage(res.ok ? 'Password updated. You can now log in.' : (data.error || 'Reset failed'));
    } catch {
      setMessage('Network error. Please try again.');
    } finally { setLoading(false); }
  }

  return (
    <div className="mx-auto max-w-md p-6">
      <h1 className="text-2xl font-semibold mb-2">Reset password</h1>
      <p className="text-sm text-slate-600 mb-4">Choose a new password for your account.</p>
      <form onSubmit={submit} className="space-y-3">
        <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
          placeholder="New password (8+ chars)" className="w-full rounded border px-3 py-2" />
        <input type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)}
          placeholder="Confirm new password" className="w-full rounded border px-3 py-2" />
        <button disabled={loading || !token} className="w-full rounded bg-slate-900 px-3 py-2 text-white disabled:opacity-50">
          {loading ? 'Updating...' : 'Update password'}
        </button>
      </form>
      {message && <p className="mt-3 text-sm">{message}</p>}
      <a href="/login" className="mt-4 inline-block text-sm underline">Back to login</a>
    </div>
  );
}
