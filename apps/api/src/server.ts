import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import type { Express } from 'express';
import { initializeDatabase } from '@hrip/database';
import { createAuthRouter } from './routes/auth.js';
import { createUsersRouter } from './routes/users.js';
import { createTenantsRouter } from './routes/tenants.js';
import { createClaimsRouter } from './routes/claims.js';
import { createFindingsRouter } from './routes/findings.js';
import { createDenialPredictionsRouter } from './routes/denial-predictions.js';
import { createWorkbenchRouter } from './routes/workbench.js';
import { createLeakageDetectionRouter } from './routes/leakage-detection.js';
import { createIntelligenceRouter } from './routes/intelligence.js';
import { errorHandler } from './middleware/error-handler.js';
import { requestLogger } from './middleware/request-logger.js';
import {
  authLimiter,
  generalLimiter,
  bulkOperationLimiter,
  passwordResetLimiter
} from './middleware/rate-limit.js';
import { initializeCsrf, csrfErrorHandler } from './middleware/csrf.js';

const app: Express = express();
const PORT = process.env.API_PORT || 3001;

// Security middleware - Helmet with enhanced CSP
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'", process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'],
        frameSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null,
      },
    },
    hsts: {
      maxAge: 31536000, // 1 year
      includeSubDomains: true,
      preload: true,
    },
  })
);

// CORS with secure defaults
app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigins = (process.env.CORS_ORIGINS || process.env.CORS_ORIGIN || 'http://localhost:3000')
        .split(',')
        .map((o) => o.trim());

      // Allow requests with no origin (e.g., mobile apps, Postman)
      if (!origin) {
        callback(null, true);
        return;
      }

      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
    maxAge: 86400, // 24 hours
  })
);

// Cookie parser (required for CSRF and HttpOnly cookies)
app.use(cookieParser());

// CSRF protection
initializeCsrf(app);

// Request parsing with size limits per endpoint
app.use(express.json({ limit: '1mb' })); // Default strict limit
app.use(express.urlencoded({ limit: '1mb', extended: true }));

// Logging
app.use(requestLogger);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/v1/auth', createAuthRouter());
app.use('/api/v1/users', createUsersRouter());
app.use('/api/v1/tenants', createTenantsRouter());
app.use('/api/v1/claims', createClaimsRouter());
app.use('/api/v1/claims/:claimId/findings', createFindingsRouter());
app.use('/api/v1', createDenialPredictionsRouter());
app.use('/api/v1/denial-analysis', createDenialPredictionsRouter());
app.use('/api/v1/workbench', createWorkbenchRouter());
app.use('/api/v1/claims', createWorkbenchRouter());
app.use('/api/v1/leakage', createLeakageDetectionRouter());
app.use('/api/v1/intelligence', createIntelligenceRouter());

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.path} not found`,
    },
  });
});

// Error handler (must be last)
app.use(errorHandler);

// Database initialization and server startup
async function startServer(): Promise<void> {
  try {
    // Connect to database
    await initializeDatabase();
    console.log('✓ Database connected');

    // Start server
    app.listen(PORT, () => {
      console.log(`✓ API server running on http://0.0.0.0:${PORT}`);
      console.log(`✓ Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    console.error('✗ Failed to start server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully...');
  process.exit(0);
});

startServer();

export default app;
