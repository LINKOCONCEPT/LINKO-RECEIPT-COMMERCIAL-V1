import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.BASE_URL || 'https://linko-receipt-api-production.up.railway.app';
const STAGE = __ENV.STAGE || 'smoke';

const STAGES = {
  smoke:  [{ duration: '30s', target: 10 }],
  load:   [{ duration: '30s', target: 50 }, { duration: '2m', target: 50 }, { duration: '30s', target: 0 }],
  stress: [{ duration: '30s', target: 100 }, { duration: '2m', target: 300 }, { duration: '30s', target: 0 }],
  peak:   [{ duration: '1m', target: 500 }, { duration: '3m', target: 1000 }, { duration: '1m', target: 0 }],
};

export const options = {
  stages: STAGES[STAGE],
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<2000'],
  },
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)'],
};

export function setup() {
  const res = http.post(
    `${BASE}/api/auth/login`,
    JSON.stringify({ email: 'test@linko.com', password: 'SecurePassword123', deviceType: 'LAPTOP' }),
    { headers: { 'Content-Type': 'application/json' } }
  );
  if (res.status !== 200) throw new Error(`Login failed: ${res.status} ${res.body}`);
  return { token: res.json('accessToken') };
}

export default function (data) {
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${data.token}` };
  const r = Math.random();

  if (r < 0.55) {
    const res = http.get(`${BASE}/api/receipts`, { headers });
    check(res, { 'list receipts 200': (x) => x.status === 200 });
  } else if (r < 0.85) {
    const payload = JSON.stringify({
      customerName: 'K6 Load Test',
      customerPhone: '08099999999',
      category: 'K6_TEST',
      currency: 'NGN',
      items: [{ description: 'K6 item', quantity: 1, unitPrice: 100 }],
      discount: 0,
      discountType: 'FLAT',
      amountPaid: 100,
      paymentMethod: 'CASH',
      idempotencyKey: `k6-${__VU}-${__ITER}-${Date.now()}`
    });
    const res = http.post(`${BASE}/api/receipts/create`, payload, { headers });
    check(res, { 'create receipt 201': (x) => x.status === 201 });
  } else if (r < 0.95) {
    const res = http.get(`${BASE}/api/analytics/sales`, { headers });
    check(res, { 'analytics 200': (x) => x.status === 200 });
  } else {
    const res = http.get(`${BASE}/api/customers?search=Grace`, { headers });
    check(res, { 'customers 200': (x) => x.status === 200 });
  }

  sleep(0.5 + Math.random() * 1.5);
}
