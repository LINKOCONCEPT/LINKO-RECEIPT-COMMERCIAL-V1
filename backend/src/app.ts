import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import authRoutes from './modules/auth.routes.js';
import passwordResetRoutes from './modules/password-reset.routes.js';
import receiptRoutes from './modules/receipt/receipt.routes.js';
import waitlistRoutes from './modules/waitlist/waitlist.routes.js';
import customerRoutes from './modules/customer/customer.routes.js';
import analyticsRoutes from './modules/analytics/analytics.routes.js';
import settingsRoutes from './modules/settings/settings.routes.js';
import subscriptionRoutes from './modules/subscription/subscription.routes.js';
import platformRoutes from './modules/platform/platform.routes.js';

const app = express();

const normalizeOrigin = (u?: string) => (u ? u.replace(/\/+$/, '') : '');

const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'https://linkoreceipt.com.ng',
  'https://www.linkoreceipt.com.ng',
  'https://linko-receipt-commercial-v1.vercel.app',
  normalizeOrigin(process.env.FRONTEND_URL),
].filter(Boolean) as string[];

const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const cleanOrigin = normalizeOrigin(origin);

    if (allowedOrigins.includes(cleanOrigin)) {
      return callback(null, true);
    }

    if (/^https:\/\/linko-receipt-commercial-v1-[a-z0-9]+-linko9\.vercel\.app$/.test(cleanOrigin)) {
      return callback(null, true);
    }

    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

// ✅ CORS FIRST — before helmet — so preflight is always answered cleanly
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// Helmet after CORS
app.use(helmet());

app.use(express.json({ limit: '10mb' }));

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Linko Trailer Engine is Running' });
});

app.use('/api/auth', passwordResetRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/receipts', receiptRoutes);
app.use('/api/waitlist', waitlistRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/subscription', subscriptionRoutes);
app.use('/api/platform', platformRoutes);

app.use((err: any, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (String(err?.message || '').includes('Not allowed by CORS')) {
    return res.status(403).json({ error: 'Origin not allowed by CORS' });
  }

  console.error('[API ERROR]', {
    message: err?.message,
    code: err?.code,
    path: req.path,
    method: req.method,
    stack: err?.stack,
  });

  const isPrisma = err?.code?.startsWith?.('P') || /prisma|Invalid `/i.test(String(err?.message || ''));
  if (isPrisma) {
    return res.status(500).json({ error: 'Something went wrong. Please try again or contact support.' });
  }

  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production' ? 'Internal Server Error' : (err?.message || 'Internal Server Error'),
  });
});

export default app;