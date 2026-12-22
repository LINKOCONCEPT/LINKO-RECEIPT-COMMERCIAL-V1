'use client';

import { FormEvent, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, LockKeyhole, Mail, Phone, Building2 } from 'lucide-react';
import { api } from '@/lib/api';

type Mode = 'login' | 'signup' | 'recovery';
type Lang = 'en' | 'pg';

const TEXT: Record<Lang, Record<string, string>> = {
  en: {
    welcome: 'Welcome back',
    create: 'Create your account',
    reset: 'Reset your password',
    introLogin: 'Sign in to securely access your business workspace.',
    introSignup: 'Register your business to start issuing receipts.',
    introReset: 'Enter your account email and we will send recovery instructions.',
    email: 'Email address',
    password: 'Password',
    businessName: 'Business name',
    phone: 'Phone number',
    signIn: 'Sign in securely',
    signUp: 'Create account',
    sending: 'Please wait...',
    forgot: 'Forgot password?',
    newHere: 'New to LINKO RECEIPT?',
    createLink: 'Create an account',
    back: 'Back to sign in',
    terms: 'By signing in or creating an account, you agree to our Terms & Privacy Policy.',
    demo: 'Continue as Demo (Test)',
    welcomeMsg: 'Welcome to LINKO RECEIPT! Your 7-day free trial has started.',
    recoveryNotice: 'Password recovery will be available shortly. Please contact support for now.',
    recoveryBtn: 'Send recovery email',
  },
  pg: {
    welcome: 'Welcome back',
    create: 'Create your account',
    reset: 'Reset your password',
    introLogin: 'Sign in make you enter your business workspace.',
    introSignup: 'Register your business make you start to issue receipt.',
    introReset: 'Put your account email, we go send recovery instructions.',
    email: 'Email address',
    password: 'Password',
    businessName: 'Business name',
    phone: 'Phone number',
    signIn: 'Sign in securely',
    signUp: 'Create account',
    sending: 'Wait small...',
    forgot: 'You forget password?',
    newHere: 'New to LINKO RECEIPT?',
    createLink: 'Create account',
    back: 'Back to sign in',
    terms: 'By signing in or creating account, you agree to our Terms & Privacy Policy.',
    demo: 'Continue as Demo (Test)',
    welcomeMsg: 'Welcome to LINKO RECEIPT! Your 7-day free trial don start.',
    recoveryNotice: 'Password recovery go work soon. Abeg contact support for now.',
    recoveryBtn: 'Send recovery email',
  },
};

function detectDeviceType(): 'PHONE' | 'LAPTOP' {
  if (typeof navigator === 'undefined') return 'LAPTOP';
  return /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'PHONE' : 'LAPTOP';
}

export default function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const showDemo = params.get("demo") === "1";

  const [mode, setMode] = useState<Mode>(params.get('recovery') === 'sent' ? 'login' : 'login');
  const [lang, setLang] = useState<Lang>('en');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [phone, setPhone] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const t = TEXT[lang];

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');

    try {
      const deviceType = detectDeviceType();

      if (mode === 'recovery') {
        setNotice(t.recoveryNotice);
        return;
      }

      if (mode === 'signup') {
        const cleanBusiness = businessName.trim();
        const cleanEmail = email.trim();
        const cleanPhone = phone.trim();

        if (cleanBusiness.length < 2) throw new Error('Please enter your business name.');
        if (cleanPhone.length < 10) throw new Error('Please enter a valid phone number.');
        if (cleanEmail.length < 5) throw new Error('Please enter a valid email address.');
        if (password.length < 8) throw new Error('Password must be at least 8 characters.');

        await api.register({
          businessName: cleanBusiness,
          email: cleanEmail,
          password,
          phone: cleanPhone,
        });

        // Auto sign-in right after registration so user enters Dashboard
        await api.login(cleanEmail, password, deviceType);
        router.replace('/');
        router.refresh();
        return;
      }

      // Standard login
      await api.login(email.trim(), password, deviceType);
      router.replace('/');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to complete this request.');
    } finally {
      setBusy(false);
    }
  }

  async function demoLogin() {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await api.login('test@linko.com', 'SecurePassword123', detectDeviceType());
      router.replace('/');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Demo login failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <div className="auth-brand">
          <img src="/linkoconcept-master-logo.webp" alt="LINKOCONCEPT LTD master logo" />
          <div>
            <b>LINKOCONCEPT LTD</b>
            <small>RC 10040021</small>
          </div>
        </div>

        {/* Language Toggle (English | Pidgin) */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 8 }}>
          <button
            type="button"
            onClick={() => setLang('en')}
            style={{
              padding: '4px 10px',
              borderRadius: 999,
              border: '1px solid #d4af37',
              background: lang === 'en' ? '#0b1f3a' : 'transparent',
              color: lang === 'en' ? '#f5e6c8' : '#0b1f3a',
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLang('pg')}
            style={{
              padding: '4px 10px',
              borderRadius: 999,
              border: '1px solid #d4af37',
              background: lang === 'pg' ? '#0b1f3a' : 'transparent',
              color: lang === 'pg' ? '#f5e6c8' : '#0b1f3a',
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            Pidgin
          </button>
        </div>

        <div className="auth-product">
          <span className="auth-eyebrow">A LINKOCONCEPT PRODUCT</span>
          <h1>LINKO RECEIPT</h1>
          <p>Built to last.</p>
        </div>

        <div className="auth-divider" />

        <h2>
          {mode === 'login' ? t.welcome : mode === 'signup' ? t.create : t.reset}
        </h2>
        <p className="auth-intro">
          {mode === 'login' ? t.introLogin : mode === 'signup' ? t.introSignup : t.introReset}
        </p>

        <form onSubmit={submit} className="auth-form">
          {mode === 'signup' && (
            <>
              <label>
                {t.businessName}
                <span className="auth-input">
                  <Building2 size={17} />
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Akubata & Sons"
                  />
                </span>
              </label>

              <label>
                {t.phone}
                <span className="auth-input">
                  <Phone size={17} />
                  <input
                    type="tel"
                    required
                    minLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="080... or +234..."
                  />
                </span>
              </label>
            </>
          )}

          <label>
            {t.email}
            <span className="auth-input">
              <Mail size={17} />
              <input
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </span>
          </label>

          {mode !== 'recovery' && (
            <label>
              {t.password}
              <span className="auth-input">
                <LockKeyhole size={17} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  minLength={8}
                  maxLength={30}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="8–30 characters"
                />
                <button
                  type="button"
                  className="auth-eye"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
            </label>
          )}

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="auth-notice" role="status">
              {notice}
            </p>
          )}

          <button className="auth-submit" disabled={busy}>
            {busy
              ? t.sending
              : mode === 'login'
              ? t.signIn
              : mode === 'signup'
              ? t.signUp
              : t.recoveryBtn}
          </button>

         {/* Demo Login — team only (requires ?demo=1 in URL) */}
          {mode === 'login' && showDemo && (
            <button
              type="button"
              onClick={demoLogin}
              disabled={busy}
              style={{
                marginTop: 8,
                width: '100%',
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid #d4af37',
                background: 'transparent',
                color: '#0b1f3a',
                fontSize: 13,
                cursor: 'pointer',
              }}
            >
              {t.demo}
            </button>
          )}
        </form>
        
        <div className="auth-links">
          {mode === 'login' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setMode('recovery');
                  setError('');
                  setNotice('');
                }}
              >
                {t.forgot}
              </button>
              <span>
                {t.newHere}{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError('');
                    setNotice('');
                  }}
                >
                  {t.createLink}
                </button>
              </span>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setNotice('');
              }}
            >
              ← {t.back}
            </button>
          )}
        </div>

        <p style={{ marginTop: 14, fontSize: 11, color: '#6b7280', textAlign: 'center' }}>
          {t.terms}{' '}
          <a href="/terms" style={{ color: '#0b1f3a', textDecoration: 'underline' }}>
            Terms
          </a>{' '}
          ·{' '}
          <a href="/privacy" style={{ color: '#0b1f3a', textDecoration: 'underline' }}>
            Privacy
          </a>
        </p>
      </section>
    </main>
  );
}