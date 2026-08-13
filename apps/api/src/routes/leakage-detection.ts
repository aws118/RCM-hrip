import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  analyzeEncounterLeakage,
  analyzePatientLeakage,
  identifyMissingCharges,
  analyzeClaimCoverage,
  generateLeakageReport,
  approveLeakageRecovery,
  recordLeakageRecovery,
} from '../services/leakage-detection.service.js';
import { getRevenueLeakageRepository } from '../repositories/revenue-leakage.repository.js';
import { authenticate, authorize, AuthenticatedRequest } from '../middleware/auth.js';

const approveRecoverySchema = z.object({
  recoveryMethod: z.string().min(1).max(255),
});

const recordRecoverySchema = z.object({
  recoveredAmount: z.number().positive(),
  recoveryMethod: z.string().min(1).max(255),
});

export function createLeakageDetectionRouter(): Router {
  const router = Router();

  /**
   * GET /api/v1/leakage/leakages
   * Get revenue leakages with filtering
   */
  router.get(
    '/leakages',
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

        const leakageRepo = getRevenueLeakageRepository();

        const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
        const offset = req.query.offset ? parseInt(req.query.offset as string) : 0;

        const leakages = await leakageRepo.listByTenant(req.auth.tenantId, {
          leakageType: req.query.leakageType as string,
          status: req.query.status as string,
          severity: req.query.severity as string,
          minAmount: req.query.minAmount ? parseInt(req.query.minAmount as string) : undefined,
          limit,
          offset,
        });

        res.status(200).json({
          success: true,
          data: {
            leakages: leakages.map((l) => ({
              id: l.id,
              leakageType: l.leakage_type,
              estimatedAmount: l.estimated_amount,
              severity: l.severity,
              confidenceScore: l.confidence_score,
              explanation: l.explanation,
              status: l.status,
              encounterId: l.encounter_id,
              serviceDate: l.service_date?.toISOString(),
              createdAt: l.created_at.toISOString(),
            })),
            count: leakages.length,
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/leakage/encounter/:encounterId
   * Analyze leakage for specific encounter
   */
  router.post(
    '/analyze-encounter/:encounterId',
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

        const { encounterId } = req.params;
        const leakages = await analyzeEncounterLeakage(encounterId, req.auth.tenantId, req.auth.userId);

        res.status(200).json({
          success: true,
          data: {
            leakages,
            count: leakages.length,
            totalEstimatedAmount: leakages.reduce((sum, l) => sum + l.estimatedAmount, 0),
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/leakage/patient/:patientId
   * Analyze leakage for specific patient
   */
  router.post(
    '/analyze-patient/:patientId',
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

        const { patientId } = req.params;
        const leakages = await analyzePatientLeakage(patientId, req.auth.tenantId, req.auth.userId);

        res.status(200).json({
          success: true,
          data: {
            leakages,
            count: leakages.length,
            totalEstimatedAmount: leakages.reduce((sum, l) => sum + l.estimatedAmount, 0),
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/leakage/scan-missing-charges
   * Identify encounters with missing charges
   */
  router.post(
    '/scan-missing-charges',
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

        const daysThreshold = req.query.days ? parseInt(req.query.days as string) : 30;
        const leakages = await identifyMissingCharges(req.auth.tenantId, daysThreshold);

        res.status(200).json({
          success: true,
          data: {
            leakages,
            count: leakages.length,
            totalEstimatedAmount: leakages.reduce((sum, l) => sum + l.estimatedAmount, 0),
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * POST /api/v1/leakage/analyze-claim/:claimId
   * Analyze charges not included in claim
   */
  router.post(
    '/analyze-claim/:claimId',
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
        const leakages = await analyzeClaimCoverage(claimId, req.auth.tenantId, req.auth.userId);

        res.status(200).json({
          success: true,
          data: {
            leakages,
            count: leakages.length,
            totalEstimatedAmount: leakages.reduce((sum, l) => sum + l.estimatedAmount, 0),
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/leakage/report
   * Generate leakage report
   */
  router.get(
    '/report',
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

        const report = await generateLeakageReport(req.auth.tenantId, req.auth.userId);

        res.status(200).json({
          success: true,
          data: { report },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * POST /api/v1/leakage/:leakageId/approve-recovery
   * Approve recovery for leakage item
   */
  router.post(
    '/:leakageId/approve-recovery',
    authenticate,
    authorize('claims:submit'),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        const { leakageId } = req.params;
        const input = approveRecoverySchema.parse(req.body);

        await approveLeakageRecovery(leakageId, req.auth.tenantId, req.auth.userId, input.recoveryMethod);

        res.status(200).json({
          success: true,
          data: {
            message: 'Recovery approved',
            leakageId,
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * POST /api/v1/leakage/:leakageId/record-recovery
   * Record actual recovery of leakage item
   */
  router.post(
    '/:leakageId/record-recovery',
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

        const { leakageId } = req.params;
        const input = recordRecoverySchema.parse(req.body);

        await recordLeakageRecovery(
          leakageId,
          req.auth.tenantId,
          req.auth.userId,
          input.recoveredAmount,
          input.recoveryMethod
        );

        res.status(200).json({
          success: true,
          data: {
            message: 'Recovery recorded',
            leakageId,
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
