const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000').replace(/\/+$/, '');

export interface UserSession {
  id: string;
  email: string;
  role: string;
  businessId: string;
}

const TOKEN_KEY = 'linko_access_token';
const REFRESH_KEY = 'linko_refresh_token';
const USER_KEY = 'linko_user';
const LAST_ACTIVITY_KEY = 'linko_last_activity';

export function saveSession(accessToken: string, refreshToken: string | undefined, user: UserSession | null | undefined) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TOKEN_KEY, accessToken || '');
  localStorage.setItem(REFRESH_KEY, refreshToken || '');
  localStorage.setItem(USER_KEY, JSON.stringify(user || null));
  localStorage.setItem(LAST_ACTIVITY_KEY, Date.now().toString());
}

export function clearSession() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(LAST_ACTIVITY_KEY);
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): UserSession | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(USER_KEY);
  try { return raw ? JSON.parse(raw) : null; } catch { return null; }
}

export function touchActivity() {
  if (typeof window === 'undefined') return;
  localStorage.setItem(LAST_ACTIVITY_KEY, Date.now().toString());
}

export function checkSessionTimeout(): 'ACTIVE' | 'WARNING' | 'EXPIRED' {
  if (typeof window === 'undefined') return 'ACTIVE';
  const last = Number(localStorage.getItem(LAST_ACTIVITY_KEY) || Date.now());
  const diff = Date.now() - last;
  if (diff >= 20 * 60 * 1000) return 'EXPIRED';
  if (diff >= 15 * 60 * 1000) return 'WARNING';
  return 'ACTIVE';
}

function isAuthFailure(status: number, message: string) {
  const msg = (message || '').toLowerCase();
  return status === 401 || msg.includes('invalid token') || msg.includes('unauthorized');
}

function isAuthEndpoint(path: string) {
  return (
    path.startsWith('/api/auth/login') ||
    path.startsWith('/api/auth/register') ||
    path.startsWith('/api/auth/forgot-password') ||
    path.startsWith('/api/auth/reset-password') ||
    path.startsWith('/api/auth/verify-email')
  );
}

async function apiRequest<T = any>(path: string, options: RequestInit = {}, wakeRetries = 2): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const fullUrl = `${API_URL}${path}`;
  let res: Response;

  try {
    res = await fetch(fullUrl, { ...options, headers });
  } catch (error) {
    console.error('[API FAIL]', { url: fullUrl, status: 0, body: null, error });
    const err: any = new Error('Network error — unable to reach server. Please check connection and try again.');
    err.isNetworkError = true;
    throw err;
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    let message = 'Request failed';
    const errVal = data?.error;

    if (typeof errVal === 'string') message = errVal;
    else if (Array.isArray(errVal)) {
      message = errVal
        .map((e: any) => {
          const f = Array.isArray(e?.path) ? e.path.join('.') : '';
          return f ? `${f}: ${e?.message || 'invalid'}` : (e?.message || JSON.stringify(e));
        })
        .join('; ');
    } else if (errVal && typeof errVal === 'object') {
      message = (errVal as any).message || JSON.stringify(errVal);
    }

    console.error('[API FAIL]', { url: fullUrl, status: res.status, body: data, message });

    if (/can'?t reach database server|timed out fetching|econnrefused/i.test(message) && wakeRetries > 0) {
      await new Promise((r) => setTimeout(r, 2500));
      return apiRequest<T>(path, options, wakeRetries - 1);
    }

    // Only treat as session expiry for protected endpoints, never for login/signup
    if (!isAuthEndpoint(path) && isAuthFailure(res.status, message)) {
      clearSession();
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
        window.location.replace('/login');
      }
      const err: any = new Error('Session expired. Please sign in again.');
      err.isAuthError = true;
      throw err;
    }

    if (/prisma|Invalid `|Unknown argument|P\d{4}/i.test(message)) {
      throw new Error('Something went wrong. Please try again or contact support.');
    }

    throw new Error(message);
  }

  return data;
}

export const api = {
  register: (body: { businessName: string; email: string; password: string; phone: string }) =>
    apiRequest('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),

  login: async (email: string, password: string, deviceType: 'PHONE' | 'LAPTOP') => {
    const data = await apiRequest<any>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, deviceType }),
    });
    const accessToken = data.accessToken || data.token || data?.data?.accessToken;
    if (!accessToken) {
      throw new Error('Login succeeded but no token returned. Please contact support.');
    }
    saveSession(accessToken, data.refreshToken || '', data.user || null);
    return data;
  },

  getAnalytics: () => apiRequest('/api/analytics/sales'),

  searchCustomers: (search: string) =>
    apiRequest(`/api/customers?search=${encodeURIComponent(search)}`),

  createCustomer: (body: { name: string; phone?: string; address?: string }) =>
    apiRequest('/api/customers', { method: 'POST', body: JSON.stringify(body) }),

  createReceipt: (body: any) =>
    apiRequest('/api/receipts/create', { method: 'POST', body: JSON.stringify(body) }),

  listReceipts: (search = '') =>
    apiRequest(`/api/receipts${search ? `?search=${encodeURIComponent(search)}` : ''}`),

  getReceipt: (id: string) => apiRequest(`/api/receipts/${id}`),

  addPayment: (id: string, body: { amount: number; method: string; reference?: string; notes?: string }) =>
    apiRequest(`/api/receipts/${id}/payment`, { method: 'POST', body: JSON.stringify(body) }),

  deleteReceipt: (id: string) =>
    apiRequest(`/api/receipts/${id}`, { method: 'DELETE' }),

  getSettings: () => apiRequest('/api/settings'),

  updateSettings: (body: any) =>
    apiRequest('/api/settings', { method: 'PATCH', body: JSON.stringify(body) }),

  getSubscriptionStatus: () => apiRequest('/api/subscription/status'),

  verifySubscription: (reference: string) =>
    apiRequest('/api/subscription/verify', { method: 'POST', body: JSON.stringify({ reference }) }),

  listMySubscriptionPayments: () => apiRequest('/api/subscription/payments'),

  initCheckout: () => apiRequest('/api/subscription/checkout', { method: 'POST' }),

  getPlatformStatus: () => apiRequest('/api/platform/public/status'),

  joinWaitlist: (body: { name: string; email: string; phone: string; businessName?: string }) =>
    apiRequest('/api/waitlist/join', { method: 'POST', body: JSON.stringify(body) }),
};