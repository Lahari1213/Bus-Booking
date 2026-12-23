import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  buildCreateOrderResponse,
  buildRefundResponse,
  buildTrackingTelemetry,
  buildVerifyOrderResponse,
  isUsingConfiguredSecret,
  SERVER_OFFERS,
  todayIST,
  validateAndComputeCoupon,
} from './api/_lib/payments';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      gatewayMode:
        process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
          ? 'razorpay_sandbox'
          : 'builtin_sandbox',
      signingConfigured: isUsingConfiguredSecret(),
      googleMapsConfigured: Boolean(process.env.VITE_GOOGLE_MAPS_API_KEY),
      todayIST: todayIST(),
    });
  });

  app.get('/api/offers', (req, res) => {
    const today = todayIST();
    const routeKey = typeof req.query.routeKey === 'string' ? req.query.routeKey.toLowerCase() : '';
    const operator = typeof req.query.operator === 'string' ? req.query.operator.toLowerCase() : '';
    const active = SERVER_OFFERS.filter((o) => {
      if (!o.active || today < o.startDate || today > o.endDate) return false;
      if (routeKey && o.scope === 'route' && !o.routes?.some((r) => r.toLowerCase() === routeKey)) return false;
      if (operator && o.scope === 'operator' && !o.operators?.some((n) => n.toLowerCase() === operator)) return false;
      return true;
    });
    return res.json({ todayIST: today, isDemo: true, offers: active });
  });

  app.post('/api/coupons/validate', (req, res) => {
    const { code, amount, routeKey, operatorName } = (req.body ?? {}) as Record<string, unknown>;
    const baseAmount = Number(amount);
    if (typeof code !== 'string' || !code.trim()) {
      return res.status(400).json({ valid: false, error: 'Please enter a coupon code.' });
    }
    if (!Number.isFinite(baseAmount) || baseAmount <= 0 || baseAmount > 200000) {
      return res.status(400).json({ valid: false, error: 'Invalid fare amount.' });
    }
    const result = validateAndComputeCoupon({
      code,
      baseAmount,
      routeKey: typeof routeKey === 'string' ? routeKey : undefined,
      operatorName: typeof operatorName === 'string' ? operatorName : undefined,
    });
    if (!result.ok) {
      return res.status(400).json({ valid: false, error: result.error });
    }
    return res.json({
      valid: true,
      code: result.offer!.code,
      title: result.offer!.title,
      originalAmount: baseAmount,
      discountAmount: result.discountAmount,
      finalAmount: result.finalAmount,
      isDemoOffer: true,
    });
  });

  app.post('/api/payments/create-order', (req, res) => {
    const result = buildCreateOrderResponse((req.body ?? {}) as Record<string, unknown>);
    return res.status(result.status).json(result.data);
  });

  app.post('/api/payments/verify', (req, res) => {
    const result = buildVerifyOrderResponse((req.body ?? {}) as Record<string, unknown>);
    return res.status(result.status).json(result.data);
  });

  app.post('/api/payments/refund', (req, res) => {
    const result = buildRefundResponse((req.body ?? {}) as Record<string, unknown>);
    return res.status(result.status).json(result.data);
  });

  app.get('/api/tracking/:routeKey', (req, res) => {
    return res.json(buildTrackingTelemetry(String(req.params.routeKey || '')));
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BusGo server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start BusGo server:', err);
  process.exit(1);
});
