import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  createTenant,
  getTenantById,
  listTenants,
  updateTenant,
  deleteTenant,
} from '../services/tenant.service.js';
import { authenticate, authorize, AuthenticatedRequest } from '../middleware/auth.js';

const createTenantSchema = z.object({
  name: z.string().min(1, 'Tenant name is required').max(255),
});

const updateTenantSchema = z.object({
  name: z.string().min(1, 'Tenant name cannot be empty').max(255).optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

export function createTenantsRouter(): Router {
  const router = Router();

  /**
   * POST /api/v1/tenants
   * Create a new tenant (admin only)
   */
  router.post(
    '/',
    authenticate,
    authorize('users:create'), // Reuse users:create for tenant creation (admin privilege)
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        const input = createTenantSchema.parse(req.body);
        const tenant = await createTenant(input, req.auth.userId);

        res.status(201).json({
          success: true,
          data: { tenant },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/tenants
   * List all tenants (admin only)
   */
  router.get(
    '/',
    authenticate,
    authorize('users:create'), // Admin privilege
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
        const offset = parseInt(req.query.offset as string) || 0;

        const result = await listTenants({ limit, offset });

        res.status(200).json({
          success: true,
          data: {
            tenants: result.tenants,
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
   * GET /api/v1/tenants/:id
   * Get specific tenant details (admin only)
   */
  router.get(
    '/:id',
    authenticate,
    authorize('users:create'), // Admin privilege
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        const tenant = await getTenantById(req.params.id);

        res.status(200).json({
          success: true,
          data: { tenant },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * PUT /api/v1/tenants/:id
   * Update tenant (admin only)
   */
  router.put(
    '/:id',
    authenticate,
    authorize('users:create'), // Admin privilege
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        const input = updateTenantSchema.parse(req.body);
        const tenant = await updateTenant(req.params.id, input, req.auth.userId);

        res.status(200).json({
          success: true,
          data: { tenant },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * DELETE /api/v1/tenants/:id
   * Delete tenant (admin only)
   */
  router.delete(
    '/:id',
    authenticate,
    authorize('users:create'), // Admin privilege
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        await deleteTenant(req.params.id, req.auth.userId);

        res.status(200).json({
          success: true,
          data: { message: 'Tenant deleted successfully' },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
