import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env, logConfigWarnings } from './config/env.js';
import { connectDB, getDatabaseStatus } from './config/db.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import analysisRoutes from './routes/analysisRoutes.js';
import { sendSuccess } from './utils/apiResponse.js';

export const app = express();

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS
const allowedOrigins = [env.clientUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'].filter(Boolean);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} is not allowed by CORS policy.`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: false, limit: '2mb' }));

// Global rate limit
app.use('/api', apiRateLimiter);

// Health & honest configuration status endpoint
app.get('/api/health', (_req, res) => {
  const db = getDatabaseStatus();
  return sendSuccess(res, {
    message: 'Briefify AI API is running.',
    data: {
      service: 'Briefify AI Backend',
      status: 'ok',
      timestamp: new Date().toISOString(),
      database: db,
      ai: {
        geminiConfigured: env.isGeminiConfigured(),
        model: env.isGeminiConfigured() ? env.geminiModel : null,
        mode: env.isGeminiConfigured() ? 'gemini' : 'rule-based',
        message: env.isGeminiConfigured()
          ? `Google Gemini AI integration is configured (${env.geminiModel}).`
          : 'GEMINI_API_KEY is empty. Using conservative rule-based fallback analysis.',
      },
    },
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/analysis', analysisRoutes);

// 404 & global error handler
app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  logConfigWarnings();
  await connectDB();

  app.listen(env.port, () => {
    console.log(`[SERVER] Briefify AI backend listening on http://localhost:${env.port}`);
    console.log(`[SERVER] Health check: http://localhost:${env.port}/api/health`);
  });
}

// Start only when invoked directly (not when imported by automated tests)
const isDirectRun =
  process.argv[1] && process.argv[1].replace(/\\/g, '/').endsWith('/server.js');

if (isDirectRun) {
  startServer().catch((err) => {
    console.error('[FATAL] Failed to start server:', err);
    process.exit(1);
  });
}

// Handle unexpected promise rejections safely
process.on('unhandledRejection', (reason) => {
  console.error('[UNHANDLED REJECTION]', reason);
});
