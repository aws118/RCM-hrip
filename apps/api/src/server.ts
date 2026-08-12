import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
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

const app: Express = express();
const PORT = process.env.API_PORT || 3001;

// Security middleware
app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  })
);

// Request parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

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
