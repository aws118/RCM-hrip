import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  getWorkbenchQueue,
  assignClaimToUser,
  reassignClaim,
  updateClaimWorkflowStatus,
  holdClaim,
  releaseClaim,
  requestClaimApproval,
  approveClaim,
  rejectClaim,
  executeBulkOperation,
} from '../services/workbench.service.js';
import { authenticate, authorize, AuthenticatedRequest } from '../middleware/auth.js';

const assignClaimSchema = z.object({
  assignedTo: z.string().uuid(),
});

const reassignClaimSchema = z.object({
  newAssignedTo: z.string().uuid(),
});

const updateWorkflowSchema = z.object({
  status: z.enum([
    'NEW',
    'UNDER_REVIEW',
    'NEEDS_CORRECTION',
    'READY_FOR_APPROVAL',
    'APPROVED',
    'REJECTED',
    'SUBMITTED',
  ]),
});

const holdClaimSchema = z.object({
  reason: z.string().min(1).max(1000),
});

const requestApprovalSchema = z.object({
  reason: z.string().max(1000).optional(),
});

const approveClaimSchema = z.object({
  approvalReason: z.string().min(1).max(1000),
  requiresCorrections: z.boolean().optional(),
  requiredCorrections: z.array(z.string().max(500)).optional(),
});

const rejectClaimSchema = z.object({
  rejectionReason: z.string().min(1).max(1000),
});

const bulkOperationSchema = z.object({
  operationType: z.enum([
    'BULK_ASSIGN',
    'BULK_UPDATE_STATUS',
    'BULK_APPROVE',
    'BULK_REJECT',
    'BULK_SUBMIT',
    'BULK_HOLD',
    'BULK_RELEASE',
  ]),
  filterCriteria: z.record(z.any()),
  updatePayload: z.record(z.any()),
});

export function createWorkbenchRouter(): Router {
  const router = Router();

  /**
   * GET /api/v1/workbench/queue
   * Get work queue for authenticated user/manager
   */
  router.get(
    '/queue',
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

        const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
        const offset = req.query.offset ? parseInt(req.query.offset as string) : 0;

        const queue = await getWorkbenchQueue(req.auth.tenantId, {
          status: req.query.status as string,
          assignedTo: req.query.assignedTo as string,
          priorityLevel: req.query.priorityLevel as string,
          limit,
          offset,
        });

        res.status(200).json({
          success: true,
          data: { queue },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * POST /api/v1/claims/:claimId/assign
   * Assign claim to user
   */
  router.post(
    '/:claimId/assign',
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

        const { claimId } = req.params;
        const input = assignClaimSchema.parse(req.body);

        await assignClaimToUser(claimId, req.auth.tenantId, input.assignedTo, req.auth.userId);

        res.status(200).json({
          success: true,
          data: {
            message: 'Claim assigned successfully',
            claimId,
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * POST /api/v1/claims/:claimId/reassign
   * Reassign claim to different user
   */
  router.post(
    '/:claimId/reassign',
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

        const { claimId } = req.params;
        const input = reassignClaimSchema.parse(req.body);

        await reassignClaim(claimId, req.auth.tenantId, input.newAssignedTo, req.auth.userId);

        res.status(200).json({
          success: true,
          data: {
            message: 'Claim reassigned successfully',
            claimId,
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * POST /api/v1/claims/:claimId/workflow-status
   * Update claim workflow status
   */
  router.post(
    '/:claimId/workflow-status',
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
        const input = updateWorkflowSchema.parse(req.body);

        await updateClaimWorkflowStatus(claimId, req.auth.tenantId, input.status, req.auth.userId);

        res.status(200).json({
          success: true,
          data: {
            message: 'Workflow status updated',
            claimId,
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * POST /api/v1/claims/:claimId/hold
   * Hold a claim with reason
   */
  router.post(
    '/:claimId/hold',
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
        const input = holdClaimSchema.parse(req.body);

        await holdClaim(claimId, req.auth.tenantId, input.reason, req.auth.userId);

        res.status(200).json({
          success: true,
          data: {
            message: 'Claim placed on hold',
            claimId,
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * POST /api/v1/claims/:claimId/release
   * Release a hold on a claim
   */
  router.post(
    '/:claimId/release',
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
        await releaseClaim(claimId, req.auth.tenantId, req.auth.userId);

        res.status(200).json({
          success: true,
          data: {
            message: 'Claim released from hold',
            claimId,
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * POST /api/v1/claims/:claimId/request-approval
   * Request approval for a claim
   */
  router.post(
    '/:claimId/request-approval',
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
        const input = requestApprovalSchema.parse(req.body);

        await requestClaimApproval(claimId, req.auth.tenantId, req.auth.userId, input.reason);

        res.status(200).json({
          success: true,
          data: {
            message: 'Approval requested',
            claimId,
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * POST /api/v1/claims/:claimId/approve
   * Approve a claim
   */
  router.post(
    '/:claimId/approve',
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

        const { claimId } = req.params;
        const input = approveClaimSchema.parse(req.body);

        await approveClaim(
          claimId,
          req.auth.tenantId,
          req.auth.userId,
          input.approvalReason,
          input.requiresCorrections,
          input.requiredCorrections
        );

        res.status(200).json({
          success: true,
          data: {
            message: 'Claim approved',
            claimId,
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * POST /api/v1/claims/:claimId/reject
   * Reject a claim
   */
  router.post(
    '/:claimId/reject',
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

        const { claimId } = req.params;
        const input = rejectClaimSchema.parse(req.body);

        await rejectClaim(claimId, req.auth.tenantId, req.auth.userId, input.rejectionReason);

        res.status(200).json({
          success: true,
          data: {
            message: 'Claim rejected',
            claimId,
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * POST /api/v1/workbench/bulk-operation
   * Execute bulk operation on claims
   */
  router.post(
    '/bulk-operation',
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

        const input = bulkOperationSchema.parse(req.body);

        const operationId = await executeBulkOperation(
          req.auth.tenantId,
          input.operationType,
          input.filterCriteria,
          input.updatePayload,
          req.auth.userId
        );

        res.status(202).json({
          success: true,
          data: {
            message: 'Bulk operation queued for processing',
            operationId,
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
