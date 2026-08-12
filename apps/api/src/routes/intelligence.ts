import { Router, Request, Response, NextFunction } from 'express';
import {
  calculateDashboardMetrics,
  generateInsights,
  generateForecast,
  getExecutiveSummary,
} from '../services/intelligence.service.js';
import { authenticate, authorize, AuthenticatedRequest } from '../middleware/auth.js';

export function createIntelligenceRouter(): Router {
  const router = Router();

  /**
   * GET /api/v1/intelligence/dashboard-metrics
   * Get comprehensive dashboard metrics
   */
  router.get(
    '/dashboard-metrics',
    authenticate,
    authorize('findings:view'),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        const metrics = await calculateDashboardMetrics(req.auth.tenantId);

        res.status(200).json({
          success: true,
          data: { metrics },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/intelligence/executive-summary
   * Get high-level executive summary
   */
  router.get(
    '/executive-summary',
    authenticate,
    authorize('findings:view'),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        const summary = await getExecutiveSummary(req.auth.tenantId);

        res.status(200).json({
          success: true,
          data: { summary },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/intelligence/insights
   * Get AI-generated insights
   */
  router.get(
    '/insights',
    authenticate,
    authorize('findings:view'),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        const insights = await generateInsights(req.auth.tenantId, req.auth.userId);

        res.status(200).json({
          success: true,
          data: {
            insights,
            count: insights.length,
            critical: insights.filter((i) => i.severity === 'CRITICAL').length,
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/intelligence/forecast/:metric
   * Get metric forecast
   */
  router.get(
    '/forecast/:metric',
    authenticate,
    authorize('findings:view'),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        const { metric } = req.params;
        const days = req.query.days ? parseInt(req.query.days as string) : 90;

        const forecast = await generateForecast(req.auth.tenantId, metric, days);

        res.status(200).json({
          success: true,
          data: { forecast },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/intelligence/health-check
   * Get system health status
   */
  router.get(
    '/health-check',
    authenticate,
    authorize('findings:view'),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        const metrics = await calculateDashboardMetrics(req.auth.tenantId);

        // Determine health status
        const health = {
          status: 'HEALTHY' as 'HEALTHY' | 'WARNING' | 'CRITICAL',
          score: 100,
          issues: [] as string[],
        };

        if (metrics.denialMetrics.denialRate > 25) {
          health.score -= 30;
          health.issues.push(`High denial rate: ${metrics.denialMetrics.denialRate.toFixed(1)}%`);
        }

        if (metrics.leakageMetrics.recoveryRate < 20) {
          health.score -= 20;
          health.issues.push(
            `Low recovery rate: ${metrics.leakageMetrics.recoveryRate.toFixed(1)}%`
          );
        }

        if (metrics.financialMetrics.collectionRate < 80) {
          health.score -= 20;
          health.issues.push(
            `Low collection rate: ${metrics.financialMetrics.collectionRate.toFixed(1)}%`
          );
        }

        if (metrics.workbenchMetrics.slaBreach > 5) {
          health.score -= 15;
          health.issues.push(`SLA breaches: ${metrics.workbenchMetrics.slaBreach}`);
        }

        if (health.score >= 80) {
          health.status = 'HEALTHY';
        } else if (health.score >= 60) {
          health.status = 'WARNING';
        } else {
          health.status = 'CRITICAL';
        }

        res.status(200).json({
          success: true,
          data: { health },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
