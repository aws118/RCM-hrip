import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  createClaim,
  getClaimById,
  listClaims,
  updateClaim,
  addDiagnosis,
  addProcedure,
  addCharge,
  addClaimNote,
  getClaimNotes,
  assignClaim,
} from '../services/claim.service.js';
import { authenticate, authorize, AuthenticatedRequest } from '../middleware/auth.js';

const createClaimSchema = z.object({
  claimId: z.string().min(1).max(100),
  patientId: z.string().min(1).max(100),
  encounterId: z.string().min(1).max(100),
  payerId: z.string().min(1).max(100),
  providerNPI: z.string().min(1).max(20),
  billType: z.string().min(1).max(10),
  frequencyCode: z.string().min(1).max(10),
  admissionDate: z.string().max(50),
  dischargeDate: z.string().max(50).optional(),
  sourceSystem: z.enum(['trakcare', 'hl7', 'fhir', 'csv', 'json', 'manual']),
  externalId: z.string().max(100).optional(),
});

const updateClaimSchema = z.object({
  payerId: z.string().max(100).optional(),
  providerNPI: z.string().max(20).optional(),
  billType: z.string().max(10).optional(),
  frequencyCode: z.string().max(10).optional(),
  admissionDate: z.string().max(50).optional(),
  dischargeDate: z.string().max(50).optional(),
});

const diagnosisSchema = z.object({
  code: z.string().min(1).max(50),
  codeSystem: z.string().min(1).max(50),
  description: z.string().min(1).max(255),
  diagnosisType: z.enum(['primary', 'secondary', 'external', 'comorbidity']),
  sequenceNumber: z.number().optional(),
  presentOnAdmission: z.string().max(10).optional(),
  onsetDate: z.string().max(50).optional(),
  resolvedDate: z.string().max(50).optional(),
});

const procedureSchema = z.object({
  code: z.string().min(1).max(50),
  codeSystem: z.string().min(1).max(50),
  description: z.string().min(1).max(255),
  serviceDate: z.string().max(50),
  providerNPI: z.string().min(1).max(20),
  units: z.number().optional(),
  modifiers: z.array(z.string().max(50)).optional(),
  laterality: z.string().max(10).optional(),
  relatedDiagnoses: z.array(z.string().max(50)).optional(),
});

const chargeSchema = z.object({
  procedureId: z.string().max(100).optional(),
  chargeCode: z.string().min(1).max(50),
  description: z.string().min(1).max(255),
  amount: z.number().positive(),
  units: z.number().positive(),
  rate: z.number().positive(),
  serviceDate: z.string().max(50),
  sequenceNumber: z.number().optional(),
});

const noteSchema = z.object({
  text: z.string().min(1).max(5000),
  noteType: z.enum(['internal', 'correction', 'review']),
});

const assignSchema = z.object({
  userId: z.string().min(1).max(100),
});

export function createClaimsRouter(): Router {
  const router = Router();

  /**
   * POST /api/v1/claims
   * Create a new claim
   */
  router.post(
    '/',
    authenticate,
    authorize('claims:create'),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        const input = createClaimSchema.parse(req.body);
        const claim = await createClaim(req.auth.tenantId, input, req.auth.userId);

        res.status(201).json({
          success: true,
          data: { claim },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/claims
   * List claims with filtering and pagination
   */
  router.get(
    '/',
    authenticate,
    authorize('claims:view'),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
        const offset = parseInt(req.query.offset as string) || 0;
        const status = req.query.status as string | undefined;
        const payerId = req.query.payer_id as string | undefined;
        const workflowStatus = req.query.workflow_status as string | undefined;
        const assignedTo = req.query.assigned_to as string | undefined;

        const result = await listClaims(req.auth.tenantId, {
          limit,
          offset,
          status,
          payer_id: payerId,
          workflow_status: workflowStatus,
          assigned_to: assignedTo,
        });

        res.status(200).json({
          success: true,
          data: {
            claims: result.claims,
            pagination: {
              total: result.total,
              limit,
              offset,
              hasMore: offset + limit < result.total,
            },
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/claims/:id
   * Get claim details with all relationships
   */
  router.get(
    '/:id',
    authenticate,
    authorize('claims:view'),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        const claim = await getClaimById(req.params.id, req.auth.tenantId);

        res.status(200).json({
          success: true,
          data: { claim },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * PUT /api/v1/claims/:id
   * Update claim (soft corrections only)
   */
  router.put(
    '/:id',
    authenticate,
    authorize('claims:edit'),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        const input = updateClaimSchema.parse(req.body);
        const claim = await updateClaim(req.params.id, req.auth.tenantId, input, req.auth.userId);

        res.status(200).json({
          success: true,
          data: { claim },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * POST /api/v1/claims/:id/diagnoses
   * Add diagnosis to claim
   */
  router.post(
    '/:id/diagnoses',
    authenticate,
    authorize('claims:edit'),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        const input = diagnosisSchema.parse(req.body);
        const diagnosis = await addDiagnosis(req.params.id, req.auth.tenantId, input, req.auth.userId);

        res.status(201).json({
          success: true,
          data: { diagnosis },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * POST /api/v1/claims/:id/procedures
   * Add procedure to claim
   */
  router.post(
    '/:id/procedures',
    authenticate,
    authorize('claims:edit'),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        const input = procedureSchema.parse(req.body);
        const procedure = await addProcedure(req.params.id, req.auth.tenantId, input, req.auth.userId);

        res.status(201).json({
          success: true,
          data: { procedure },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * POST /api/v1/claims/:id/charges
   * Add charge to claim
   */
  router.post(
    '/:id/charges',
    authenticate,
    authorize('claims:edit'),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        const input = chargeSchema.parse(req.body);
        const charge = await addCharge(req.params.id, req.auth.tenantId, input, req.auth.userId);

        res.status(201).json({
          success: true,
          data: { charge },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * POST /api/v1/claims/:id/notes
   * Add note to claim
   */
  router.post(
    '/:id/notes',
    authenticate,
    authorize('claims:view'),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        const input = noteSchema.parse(req.body);
        const note = await addClaimNote(
          req.params.id,
          req.auth.tenantId,
          input.text,
          input.noteType,
          req.auth.userId
        );

        res.status(201).json({
          success: true,
          data: { note },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/claims/:id/notes
   * Get all notes for claim
   */
  router.get(
    '/:id/notes',
    authenticate,
    authorize('claims:view'),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        const notes = await getClaimNotes(req.params.id, req.auth.tenantId);

        res.status(200).json({
          success: true,
          data: { notes },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * POST /api/v1/claims/:id/assign
   * Assign claim to user
   */
  router.post(
    '/:id/assign',
    authenticate,
    authorize('claims:assign'),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        const input = assignSchema.parse(req.body);
        await assignClaim(req.params.id, req.auth.tenantId, input.userId, req.auth.userId);

        res.status(200).json({
          success: true,
          data: { message: 'Claim assigned successfully' },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
