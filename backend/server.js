import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import morgan from 'morgan';

import authRoutes from './routes/authRoutes.js';
import complaintRoutes from './routes/complaintRoutes.js';
import voteRoutes from './routes/voteRoutes.js';
import hodRoutes from './routes/hodRoutes.js';
import principalRoutes from './routes/principalRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import rateLimit from 'express-rate-limit';

dotenv.config();

const requiredEnv = [
  'DATABASE_URL',
  'JWT_SECRET',
  'ENCRYPTION_KEY',
];

requiredEnv.forEach((key) => {
  if (!process.env[key]) {
    console.error(`❌ Missing ENV: ${key}`);
    process.exit(1);
  }
});

try {
  await import('./jobs/votingCron.js');
  await import('./jobs/escalationCron.js');
  await import('./jobs/reminderCron.js');
  console.log('✅ Cron jobs initialized');
} catch (err) {
  console.error('❌ Cron job init failed:', err.message);
}

const app = express();

app.use(cors({
  origin: (origin, callback) => {
    const allowed = [process.env.FRONTEND_URL || 'http://localhost:5173'];
    if (!origin || allowed.includes(origin)) return callback(null, true);
    callback(new Error(`CORS blocked: ${origin}`));
  },
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
if (process.env.NODE_ENV !== 'production') app.use(morgan('dev'));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
});
app.use('/api/', limiter);

const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
});
app.use('/api/auth', authLimiter);

app.use('/api/auth',       authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/votes',      voteRoutes);
app.use('/api/hod',        hodRoutes);
app.use('/api/principal',  principalRoutes);
app.use('/api/admin',      adminRoutes);
app.use('/api/analytics',  analyticsRoutes);

app.get('/health', (req, res) => res.json({
  status: 'ok',
  environment: process.env.NODE_ENV || 'development',
  timestamp: new Date().toISOString(),
}));

app.use((req, res) => res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` }));

app.use((err, req, res, next) => {
  console.error(`[ERROR] ${req.method} ${req.originalUrl}`, err);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message
  });
});

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () =>
  console.log(`🚀 RaiseIt backend on port ${PORT} [${process.env.NODE_ENV || 'development'}]`)
);

['SIGTERM', 'SIGINT'].forEach(sig =>
  process.on(sig, () => server.close(() => process.exit(0)))
);
