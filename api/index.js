import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import authRoutes from './routes/authRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import expenseRoutes from './routes/expenseRoutes.js';
import budgetRoutes from './routes/budgetRoutes.js';
import goalRoutes from './routes/goalRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { isSupabaseConfigured } from './utils/supabase.js';

const app = express();

// Basic security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Parse ALLOWED_ORIGINS from env; allow same-origin requests and localhost dev
const configuredOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests without Origin header (same-origin, curl, Vercel internal)
      if (!origin) return callback(null, true);
      if (configuredOrigins.includes(origin) || /^http:\/\/localhost:\d+$/.test(origin)) {
        return callback(null, true);
      }
      // Allow Vercel preview/production domains matching current host
      if (process.env.VERCEL_URL && origin === `https://${process.env.VERCEL_URL}`) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));

// Public health check endpoint (safe — returns no secrets)
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'Kharcha Pani API',
    tagline: 'Track Kharch, Plan Behtar!',
    status: 'ok',
    supabase_configured: isSupabaseConfigured(),
    timestamp: new Date().toISOString(),
  });
});

// Mount REST API routes
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/budgets', budgetRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/dashboard', dashboardRoutes);

// 404 & global error handling
app.use('/api', notFoundHandler);
app.use(errorHandler);

export default app;
