'use client';

import { useState } from 'react';

export function ClearLocalModal({
  open,
  onClose,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
    >
      <div
        style={{
          background: '#fff',
          borderRadius: 12,
          padding: 20,
          maxWidth: 420,
          width: '90%',
        }}
      >
        <h3 style={{ fontWeight: 700, marginBottom: 8 }}>Clear local data?</h3>
        <p style={{ fontSize: 14, color: '#4b5563', marginBottom: 16 }}>
          This will remove offline cached data on this device. Your receipts and
          customers on the server are not affected. You can always download them
          again after login.
        </p>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button type="button" onClick={onClose} style={{ padding: '8px 12px' }}>
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            style={{
              background: '#0b1f3a',
              color: '#fff',
              padding: '8px 12px',
              borderRadius: 6,
            }}
          >
            Clear local data
          </button>
        </div>
      </div>
    </div>
  );
}

export function DeleteAccountModal({
  open,
  onClose,
  onSubmit,
  busy,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: { confirm: string; password: string }) => void;
  busy?: boolean;
}) {
  const [confirmText, setConfirmText] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (!open) return null;

  function handleSubmit(e: any) {
    e.preventDefault();
    setError('');

    if (confirmText !== 'DELETE') {
      setError('Please type DELETE exactly (capital letters).');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    onSubmit({ confirm: confirmText, password });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          background: '#fff',
          borderRadius: 12,
          padding: 20,
          maxWidth: 460,
          width: '90%',
        }}
      >
        <h3 style={{ fontWeight: 700, marginBottom: 8 }}>Delete your account?</h3>
        <p style={{ fontSize: 14, color: '#4b5563', marginBottom: 12 }}>
          This permanently deletes your account, business, receipts, and customers.
          Before you continue, please export your data and keep it safe — once deleted,
          it cannot be recovered.
        </p>

        <label style={{ display: 'block', fontSize: 12, marginBottom: 6 }}>
          Type <b>DELETE</b> to confirm
          <input
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="DELETE"
            style={{
              display: 'block',
              width: '100%',
              border: '1px solid #d1d5db',
              borderRadius: 6,
              padding: '8px 10px',
              marginTop: 4,
            }}
          />
        </label>

        <label style={{ display: 'block', fontSize: 12, marginBottom: 12 }}>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            style={{
              display: 'block',
              width: '100%',
              border: '1px solid #d1d5db',
              borderRadius: 6,
              padding: '8px 10px',
              marginTop: 4,
            }}
          />
        </label>

        {error && (
          <p
            role="alert"
            style={{
              color: '#b91c1c',
              fontSize: 13,
              marginBottom: 12,
            }}
          >
            {error}
          </p>
        )}

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button type="button" onClick={onClose} style={{ padding: '8px 12px' }}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            style={{
              background: '#b91c1c',
              color: '#fff',
              padding: '8px 12px',
              borderRadius: 6,
              opacity: busy ? 0.6 : 1,
            }}
          >
            {busy ? 'Deleting…' : 'Delete account permanently'}
          </button>
        </div>
      </form>
    </div>
  );
}