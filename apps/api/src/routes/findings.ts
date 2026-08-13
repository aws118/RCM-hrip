import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  createFinding,
  getFindingById,
  getFindingsByClaimId,
  getValidationSummary,
  getFindingsBySeverity,
  getFindingsByType,
  bulkCreateFindings,
  deleteAllFindingsForClaim,
  validateClaimReadiness,
} from '../services/finding.service.js';
import { authenticate, authorize, AuthenticatedRequest } from '../middleware/auth.js';

const createFindingSchema = z.object({
  findingType: z.string().min(1).max(100),
  severity: z.enum(['PASS', 'WARNING', 'ERROR', 'BLOCK']),
  title: z.string().min(1).max(255),
  description: z.string().min(1).max(1000),
  explanation: z.string().min(1).max(2000),
  evidence: z.string().min(1).max(2000),
  recommendedAction: z.string().min(1).max(1000),
  relatedEntity: z
    .object({
      type: z.enum(['diagnosis', 'procedure', 'charge', 'coverage', 'provider', 'patient']),
      id: z.string().max(100),
      value: z.string().max(500).optional(),
    })
    .optional(),
  ruleId: z.string().max(100).optional(),
  ruleVersion: z.number().optional(),
  confidenceScore: z.number().min(0).max(1).optional(),
  source: z.enum(['deterministic', 'ai']),
});

const bulkCreateFindingsSchema = z.array(createFindingSchema).min(1);

export function createFindingsRouter(): Router {
  const router = Router();

  /**
   * POST /api/v1/claims/:claimId/findings
   * Create a validation finding for a claim
   */
  router.post(
    '/',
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

        // Extract claimId from route (will be added when mounted)
        const claimId = req.params.claimId || req.body.claimId;
        if (!claimId) {
          res.status(400).json({
            success: false,
            error: { code: 'VALIDATION_ERROR', message: 'claimId is required' },
          });
          return;
        }

        const input = createFindingSchema.parse(req.body);
        const finding = await createFinding(claimId, req.auth.tenantId, input, req.auth.userId);

        res.status(201).json({
          success: true,
          data: { finding },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/claims/:claimId/findings
   * Get all findings for a claim with optional filtering
   */
  router.get(
    '/',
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

        const claimId = req.params.claimId;
        if (!claimId) {
          res.status(400).json({
            success: false,
            error: { code: 'VALIDATION_ERROR', message: 'claimId is required' },
          });
          return;
        }

        const severity = req.query.severity as string | undefined;
        const findingType = req.query.finding_type as string | undefined;

        const findings = await getFindingsByClaimId(claimId, req.auth.tenantId, {
          severity,
          findingType,
        });

        res.status(200).json({
          success: true,
          data: { findings, count: findings.length },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/claims/:claimId/findings/summary
   * Get validation summary for a claim
   */
  router.get(
    '/summary',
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

        const claimId = req.params.claimId;
        if (!claimId) {
          res.status(400).json({
            success: false,
            error: { code: 'VALIDATION_ERROR', message: 'claimId is required' },
          });
          return;
        }

        const summary = await getValidationSummary(claimId, req.auth.tenantId);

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
   * GET /api/v1/claims/:claimId/findings/readiness
   * Check if claim is ready for submission
   */
  router.get(
    '/readiness',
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

        const claimId = req.params.claimId;
        if (!claimId) {
          res.status(400).json({
            success: false,
            error: { code: 'VALIDATION_ERROR', message: 'claimId is required' },
          });
          return;
        }

        const readiness = await validateClaimReadiness(claimId, req.auth.tenantId);

        res.status(200).json({
          success: true,
          data: { readiness },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/claims/:claimId/findings/:findingId
   * Get specific finding by ID
   */
  router.get(
    '/:findingId',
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

        const claimId = req.params.claimId;
        const findingId = req.params.findingId;

        if (!claimId || !findingId) {
          res.status(400).json({
            success: false,
            error: { code: 'VALIDATION_ERROR', message: 'claimId and findingId are required' },
          });
          return;
        }

        const finding = await getFindingById(findingId, claimId, req.auth.tenantId);

        res.status(200).json({
          success: true,
          data: { finding },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/claims/:claimId/findings/by-severity/:severity
   * Get findings filtered by severity
   */
  router.get(
    '/by-severity/:severity',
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

        const claimId = req.params.claimId;
        const severity = req.params.severity;

        const findings = await getFindingsBySeverity(claimId, req.auth.tenantId, severity);

        res.status(200).json({
          success: true,
          data: { findings, count: findings.length },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/claims/:claimId/findings/by-type/:type
   * Get findings filtered by type
   */
  router.get(
    '/by-type/:type',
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

        const claimId = req.params.claimId;
        const type = req.params.type;

        const findings = await getFindingsByType(claimId, req.auth.tenantId, type);

        res.status(200).json({
          success: true,
          data: { findings, count: findings.length },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * POST /api/v1/claims/:claimId/findings/bulk
   * Create multiple findings at once
   */
  router.post(
    '/bulk',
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

        const claimId = req.params.claimId;
        if (!claimId) {
          res.status(400).json({
            success: false,
            error: { code: 'VALIDATION_ERROR', message: 'claimId is required' },
          });
          return;
        }

        const inputs = bulkCreateFindingsSchema.parse(req.body);
        const findings = await bulkCreateFindings(claimId, req.auth.tenantId, inputs, req.auth.userId);

        res.status(201).json({
          success: true,
          data: { findings, count: findings.length },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * DELETE /api/v1/claims/:claimId/findings
   * Clear all findings for a claim
   */
  router.delete(
    '/',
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

        const claimId = req.params.claimId;
        if (!claimId) {
          res.status(400).json({
            success: false,
            error: { code: 'VALIDATION_ERROR', message: 'claimId is required' },
          });
          return;
        }

        const deletedCount = await deleteAllFindingsForClaim(
          claimId,
          req.auth.tenantId,
          req.auth.userId
        );

        res.status(200).json({
          success: true,
          data: { message: `Deleted ${deletedCount} findings`, deletedCount },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
