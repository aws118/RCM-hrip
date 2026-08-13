import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { loginUser, refreshAccessToken, logoutUser } from '../services/auth.service.js';
import { authenticate, requireAuth, AuthenticatedRequest } from '../middleware/auth.js';
import { authLimiter, passwordResetLimiter } from '../middleware/rate-limit.js';

const loginSchema = z.object({
  email: z.string().email('Invalid email address').max(255, 'Email address too long'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(255, 'Password too long'),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token required').max(1000, 'Refresh token too long'),
});

export function createAuthRouter(): Router {
  const router = Router();

  /**
   * POST /api/v1/auth/login
   * Authenticate user and return access + refresh tokens
   * Rate limited: 5 attempts per 15 minutes to prevent brute force
   */
  router.post(
    '/login',
    authLimiter,
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const input = loginSchema.parse(req.body);
        const result = await loginUser(input);
        res.status(200).json(result);
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * POST /api/v1/auth/refresh
   * Generate new access token from refresh token
   * Rate limited: 5 attempts per 15 minutes
   */
  router.post(
    '/refresh',
    authLimiter,
    async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const input = refreshSchema.parse(req.body);
        const result = await refreshAccessToken(input.refreshToken);
        res.status(200).json({
          success: true,
          data: result,
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * POST /api/v1/auth/logout
   * Log out user (requires authentication)
   */
  router.post(
    '/logout',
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

        await logoutUser(req.auth.userId, req.auth.tenantId);

        res.status(200).json({
          success: true,
          data: { message: 'Logged out successfully' },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/auth/me
   * Get current user information (requires authentication)
   */
  router.get(
    '/me',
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

        res.status(200).json({
          success: true,
          data: {
            user: req.auth,
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * POST /api/v1/auth/verify
   * Verify JWT token validity
   */
  router.post(
    '/verify',
    authenticate,
    async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
      try {
        if (!req.auth) {
          res.status(401).json({
            success: false,
            error: { code: 'UNAUTHORIZED', message: 'Invalid token' },
          });
          return;
        }

        res.status(200).json({
          success: true,
          data: {
            valid: true,
            user: req.auth,
          },
        });
      } catch (error) {
        next(error);
      }
    }
  );

  /**
   * GET /api/v1/auth/csrf-token
   * Get CSRF token for state-changing requests
   */
  router.get(
    '/csrf-token',
    (req: Request, res: Response): void => {
      res.json({
        csrfToken: (req as any).csrfToken(),
      });
    }
  );

  return router;
}
