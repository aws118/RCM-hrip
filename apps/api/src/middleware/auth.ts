import type { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, UnauthorizedError, hasPermission } from '@hrip/auth';
import type { AuthContext } from '@hrip/auth';

export interface AuthenticatedRequest extends Request {
  auth?: AuthContext;
}

export function authenticate(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Missing or invalid authorization header');
    }

    const token = authHeader.substring(7);
    const payload = verifyAccessToken(token);

    req.auth = {
      userId: payload.userId,
      email: payload.email,
      tenantId: payload.tenantId,
      role: payload.role,
    };

    next();
  } catch (error) {
    next(error);
  }
}

export function authorize(...permissions: string[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }

    const hasRequired = permissions.some((perm) =>
      hasPermission(req.auth!.role, perm)
    );

    if (!hasRequired) {
      next(
        new UnauthorizedError(
          `Missing required permissions: ${permissions.join(', ')}`
        )
      );
      return;
    }

    next();
  };
}

export function requireAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  if (!req.auth) {
    next(new UnauthorizedError('Authentication required'));
    return;
  }
  next();
}
