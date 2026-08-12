import express, { Request, Response, NextFunction } from 'express';
import { register, Counter, Histogram, Gauge } from 'prom-client';

// HTTP request metrics
export const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.005, 0.01, 0.05, 0.1, 0.5, 1, 2, 5],
});

export const httpRequestTotal = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
});

export const httpErrorsTotal = new Counter({
  name: 'http_errors_total',
  help: 'Total number of HTTP errors',
  labelNames: ['method', 'route', 'status_code', 'error_type'],
});

// Database metrics
export const dbQueryDuration = new Histogram({
  name: 'db_query_duration_seconds',
  help: 'Duration of database queries in seconds',
  labelNames: ['query_type', 'table'],
  buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1],
});

export const dbConnectionsActive = new Gauge({
  name: 'db_connections_active',
  help: 'Number of active database connections',
});

export const dbConnectionsWaiting = new Gauge({
  name: 'db_connections_waiting',
  help: 'Number of waiting database connections',
});

export const dbConnectionsIdle = new Gauge({
  name: 'db_connections_idle',
  help: 'Number of idle database connections',
});

// Business logic metrics
export const claimsProcessed = new Counter({
  name: 'claims_processed_total',
  help: 'Total number of claims processed',
  labelNames: ['status', 'tenant_id'],
});

export const claimsRejected = new Counter({
  name: 'claims_rejected_total',
  help: 'Total number of claims rejected',
  labelNames: ['reason', 'tenant_id'],
});

export const denialPredictionAccuracy = new Gauge({
  name: 'denial_prediction_accuracy',
  help: 'Accuracy of denial predictions',
  labelNames: ['model_version'],
});

export const denialRateGauge = new Gauge({
  name: 'denial_rate',
  help: 'Current denial rate percentage',
  labelNames: ['tenant_id'],
});

export const revenueLeakageDetected = new Counter({
  name: 'revenue_leakage_detected_total',
  help: 'Total revenue leakage detected in dollars',
  labelNames: ['leakage_type', 'tenant_id'],
});

export const revenueLeakageRecovered = new Counter({
  name: 'revenue_leakage_recovered_total',
  help: 'Total revenue leakage recovered in dollars',
  labelNames: ['leakage_type', 'tenant_id'],
});

// Application health metrics
export const appRestarts = new Counter({
  name: 'app_restarts_total',
  help: 'Total number of application restarts',
});

export const apiUptime = new Gauge({
  name: 'api_uptime_seconds',
  help: 'Application uptime in seconds',
});

// Middleware to track HTTP metrics
export function metricsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();
  const method = req.method;
  const route = req.route?.path || req.path;

  // Track response
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    const statusCode = res.statusCode.toString();

    httpRequestDuration.labels(method, route, statusCode).observe(duration);
    httpRequestTotal.labels(method, route, statusCode).inc();

    if (res.statusCode >= 400) {
      const errorType = res.statusCode >= 500 ? 'server_error' : 'client_error';
      httpErrorsTotal.labels(method, route, statusCode, errorType).inc();
    }
  });

  next();
}

// Metrics endpoint
export function metricsRouter(): express.Router {
  const router = express.Router();

  router.get('/metrics', (_req: Request, res: Response) => {
    res.set('Content-Type', register.contentType);
    res.end(register.metrics());
  });

  return router;
}

// Helper functions to track business metrics
export function trackClaimProcessed(status: string, tenantId: string): void {
  claimsProcessed.labels(status, tenantId).inc();
}

export function trackClaimRejected(reason: string, tenantId: string): void {
  claimsRejected.labels(reason, tenantId).inc();
}

export function trackRevenueLeakageDetected(
  leakageType: string,
  amount: number,
  tenantId: string
): void {
  revenueLeakageDetected.labels(leakageType, tenantId).inc(amount);
}

export function trackRevenueLeakageRecovered(
  leakageType: string,
  amount: number,
  tenantId: string
): void {
  revenueLeakageRecovered.labels(leakageType, tenantId).inc(amount);
}

export function updateDenialRate(rate: number, tenantId: string): void {
  denialRateGauge.labels(tenantId).set(rate);
}

export function updateDatabaseMetrics(
  active: number,
  waiting: number,
  idle: number
): void {
  dbConnectionsActive.set(active);
  dbConnectionsWaiting.set(waiting);
  dbConnectionsIdle.set(idle);
}

export function recordDatabaseQuery(
  queryType: string,
  table: string,
  durationMs: number
): void {
  dbQueryDuration.labels(queryType, table).observe(durationMs / 1000);
}
