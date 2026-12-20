import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';

import { connectDB, getDBStatus } from './config/db.js';
import { isRazorpayConfigured } from './config/razorpay.js';
import { seedDatabaseIfEmpty } from './utils/seed.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import { generalApiLimiter } from './middleware/rateLimitMiddleware.js';

import authRoutes from './routes/authRoutes.js';
import publicRoutes from './routes/publicRoutes.js';
import userRoutes from './routes/userRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import fitnessRoutes from './routes/fitnessRoutes.js';
import { razorpayWebhook } from './controllers/paymentController.js';

dotenv.config();

const app = express();

// Trust explicitly configured reverse proxy hop count (Render/Vercel = 1)
app.set('trust proxy', Number(process.env.TRUST_PROXY_HOPS || 1));

// Security & logging
app.use(helmet());
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

const normalizeOrigin = (url) => String(url || '').trim().replace(/\/+$/, '');
const envOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

const devOrigins =
  process.env.NODE_ENV !== 'production'
    ? [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:5174',
        'http://127.0.0.1:5174',
      ]
    : [];

const allowedOrigins = Array.from(new Set([...envOrigins, ...devOrigins]));

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const cleanOrigin = normalizeOrigin(origin);
      if (allowedOrigins.includes(cleanOrigin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);

// Rate limiting for API endpoints (MongoDB-backed; skips Razorpay webhook)
app.use('/api', generalApiLimiter);

// Razorpay webhook MUST receive raw body before express.json()
app.post(
  '/api/payments/webhook',
  express.raw({ type: 'application/json' }),
  razorpayWebhook
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Root & Health check
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    service: 'FitZone API',
    health: '/api/health',
  });
});

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    service: 'FitZone API',
    environment: process.env.NODE_ENV || 'development',
    database: getDBStatus(),
    razorpayConfigured: isRazorpayConfigured(),
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/user', userRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/fitness', fitnessRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  const dbConnected = await connectDB();
  if (dbConnected) {
    try {
      await seedDatabaseIfEmpty();
    } catch (err) {
      console.error('[Seed] Error during initial seed:', err.message);
    }
  }

  app.listen(PORT, () => {
    console.log(`[Server] FitZone API running on http://localhost:${PORT}`);
  });
};

if (process.env.NODE_ENV !== 'test') {
  startServer();
}

export default app;
