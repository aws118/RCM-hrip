import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  predictClaimDenial,
  getDenialPrediction,
  getRiskAnalysis,
  recordDenialOutcome,
  getDenialStats,
} from '../services/denial-prediction.service.js';
import { authenticate, authorize, AuthenticatedRequest } from '../middleware/auth.js';

const denialOutcomeSchema = z.object({
  outcomeStatus: z.enum(['PAID', 'DENIED', 'PARTIAL_DENIAL', 'APPEALED', 'WITHDRAWN']),
  denialCode: z.string().optional(),
  denialReason: z.string().optional(),
  billedAmount: z.number().positive().optional(),
  paidAmount: z.number().nonnegative().optional(),
  deniedAmount: z.number().nonnegative().optional(),
  responseDate: z.string().datetime().optional(),
});

export function createDenialPredictionsRouter(): Router {
  const router = Router();

  /**
   * POST /api/v1/claims/:claimId/denial-prediction
   * Predict denial probability for a claim
   */
  router.post(
    '/:claimId/denial-prediction',
    authenticate,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        const { claimId } = req.params;
        const prediction = await predictClaimDenial(claimId, req.auth.tenantId, req.auth.userId);

        res.status(200).json({
          success: true,
          data: { prediction },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/claims/:claimId/denial-prediction
   * Get denial prediction for a claim
   */
  router.get(
    '/:claimId/denial-prediction',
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

        const { claimId } = req.params;
        const prediction = await getDenialPrediction(claimId, req.auth.tenantId);

        if (!prediction) {
          res.status(404).json({
            success: false,
            error: { code: 'NOT_FOUND', message: 'No prediction found for this claim' },
          });
          return;
        }

        res.status(200).json({
          success: true,
          data: { prediction },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/claims/:claimId/denial-risk-factors
   * Get detailed risk analysis for a claim
   */
  router.get(
    '/:claimId/denial-risk-factors',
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

        const { claimId } = req.params;
        const analysis = await getRiskAnalysis(claimId, req.auth.tenantId);

        res.status(200).json({
          success: true,
          data: { analysis },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * POST /api/v1/claims/:claimId/denial-outcome
   * Record actual denial outcome for a claim
   */
  router.post(
    '/:claimId/denial-outcome',
    authenticate,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        const { claimId } = req.params;
        const input = denialOutcomeSchema.parse(req.body);

        await recordDenialOutcome(
          claimId,
          req.auth.tenantId,
          input.outcomeStatus,
          {
            denialCode: input.denialCode,
            denialReason: input.denialReason,
            billedAmount: input.billedAmount,
            paidAmount: input.paidAmount,
            deniedAmount: input.deniedAmount,
            responseDate: input.responseDate ? new Date(input.responseDate) : undefined,
          },
          req.auth.userId
        );

        res.status(200).json({
          success: true,
          data: {
            message: 'Denial outcome recorded successfully',
            claimId,
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/denial-analysis/stats
   * Get denial statistics for tenant
   */
  router.get(
    '/stats',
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

        const stats = await getDenialStats(req.auth.tenantId);

        res.status(200).json({
          success: true,
          data: { stats },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
