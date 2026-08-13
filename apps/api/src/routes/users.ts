import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  createUser,
  getUserById,
  listUsers,
  updateUser,
  deleteUser,
} from '../services/user.service.js';
import { authenticate, authorize, AuthenticatedRequest } from '../middleware/auth.js';

const createUserSchema = z.object({
  email: z.string().email('Invalid email address').max(255),
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  password: z.string().min(8, 'Password must be at least 8 characters').max(255),
  role: z.enum(['admin', 'manager', 'analyst']),
});

const updateUserSchema = z.object({
  email: z.string().email('Invalid email address').max(255).optional(),
  firstName: z.string().min(1, 'First name cannot be empty').max(100).optional(),
  lastName: z.string().min(1, 'Last name cannot be empty').max(100).optional(),
  role: z.enum(['admin', 'manager', 'analyst']).optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

export function createUsersRouter(): Router {
  const router = Router();

  /**
   * POST /api/v1/users
   * Create a new user (admin only)
   */
  router.post(
    '/',
    authenticate,
    authorize('users:create'),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        const input = createUserSchema.parse(req.body);
        const user = await createUser(req.auth.tenantId, input, req.auth.userId);

        res.status(201).json({
          success: true,
          data: { user },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/users
   * List users in tenant (admin/manager)
   */
  router.get(
    '/',
    authenticate,
    authorize('users:view'),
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

        const result = await listUsers(req.auth.tenantId, { limit, offset, status });

        res.status(200).json({
          success: true,
          data: {
            users: result.users,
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
   * GET /api/v1/users/:id
   * Get specific user details (admin/manager can see their team)
   */
  router.get(
    '/:id',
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

        // Users can view their own profile, admins can view anyone
        if (req.params.id !== req.auth.userId && req.auth.role !== 'admin') {
          res.status(403).json({
            success: false,
            error: { code: 'FORBIDDEN', message: 'Cannot view other users' },
          });
          return;
        }

        const user = await getUserById(req.params.id, req.auth.tenantId);

        res.status(200).json({
          success: true,
          data: { user },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * PUT /api/v1/users/:id
   * Update user (admin only)
   */
  router.put(
    '/:id',
    authenticate,
    authorize('users:edit'),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        const input = updateUserSchema.parse(req.body);
        const user = await updateUser(req.params.id, req.auth.tenantId, input, req.auth.userId);

        res.status(200).json({
          success: true,
          data: { user },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * DELETE /api/v1/users/:id
   * Delete user (admin only)
   */
  router.delete(
    '/:id',
    authenticate,
    authorize('users:delete'),
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Not authenticated' },
          });
          return;
        }

        await deleteUser(req.params.id, req.auth.tenantId, req.auth.userId);

        res.status(200).json({
          success: true,
          data: { message: 'User deleted successfully' },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  return router;
}
