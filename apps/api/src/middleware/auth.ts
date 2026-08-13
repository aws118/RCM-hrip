import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../errors/errors.js';
import type { JWTPayload } from '../types/index.js';

export interface AuthenticatedRequest extends Request {
  auth?: JWTPayload;
}

/**
 * FIXED: Bearer token extraction with strict format validation
 * Previous: token = authHeader.substring(7) - accepted malformed tokens
 * Fixed: Validates Bearer scheme and token format
 */
export function authenticate(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      throw new UnauthorizedError('Missing authorization header');
    }

    // Validate "Bearer <token>" format strictly
    const parts = authHeader.split(' ');
    if (parts.length !== 2) {
      throw new UnauthorizedError('Invalid authorization header format');
    }

    const [scheme, token] = parts;

    if (scheme.toLowerCase() !== 'bearer') {
      throw new UnauthorizedError('Authorization scheme must be Bearer');
    }

    if (!token) {
      throw new UnauthorizedError('Missing bearer token');
    }

    // Validate token minimum length (JWT tokens are typically >100 chars)
    if (token.length < 50) {
      throw new UnauthorizedError('Invalid token format');
    }

    // Verify JWT signature and expiry
    const payload = verifyAccessToken(token);
    req.auth = payload;
    next();
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      next(error);
    } else if (error instanceof jwt.JsonWebTokenError) {
      next(new UnauthorizedError('Invalid or expired token'));
    } else {
      next(error);
    }
  }
}

/**
 * FIXED: Authorization middleware
 * Previous: Used .some() - user with ANY permission passed checks
 * Fixed: Uses .every() - user must have ALL specified permissions
 *
 * Usage:
 *   Single permission: authorize('claims:edit')
 *   Multiple permissions: authorize('claims:edit', 'claims:submit')
 */
export function authorize(...requiredPermissions: string[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }

    // Require ALL specified permissions (fixed from .some())
    const hasAllPermissions = requiredPermissions.every((permission) =>
      hasPermission(req.auth!.role, permission)
    );

    if (!hasAllPermissions) {
      const missingPermissions = requiredPermissions.filter(
        (p) => !hasPermission(req.auth!.role, p)
      );
      next(
        new UnauthorizedError(`Missing required permissions: ${missingPermissions.join(', ')}`)
      );
      return;
    }

    next();
  };
}

/**
 * FIXED: Authorization - Allow any of multiple permissions
 * Use when user needs ONE of several possible permissions
 */
export function authorizeAny(...permissionsOptions: string[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.auth) {
      next(new UnauthorizedError('Authentication required'));
      return;
    }

    // Require ANY of specified permissions
    const hasAnyPermission = permissionsOptions.some((permission) =>
      hasPermission(req.auth!.role, permission)
    );

    if (!hasAnyPermission) {
      next(
        new UnauthorizedError(
          `Requires one of: ${permissionsOptions.join(', ')}`
        )
      );
      return;
    }

    next();
  };
}

/**
 * Require authentication without specific authorization check
 */
export function requireAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  if (!req.auth) {
    next(new UnauthorizedError('Authentication required'));
    return;
  }
  next();
}

/**
 * Check if user role has specific permission
 */
function hasPermission(role: string, permission: string): boolean {
  const rolePermissions: Record<string, string[]> = {
    admin: ['*'],
    manager: [
      'users:view',
      'users:edit',
      'users:create',
      'claims:view',
      'claims:edit',
      'claims:create',
      'claims:submit',
      'findings:view',
      'denials:view',
      'workbench:assign',
      'workbench:review',
      'leakage:view',
      'intelligence:view',
    ],
    reviewer: [
      'claims:view',
      'findings:view',
      'denials:view',
      'workbench:review',
      'leakage:view',
      'intelligence:view',
    ],
    analyst: [
      'claims:view',
      'claims:edit',
      'claims:create',
      'findings:view',
      'denials:view',
      'workbench:assign',
      'leakage:view',
      'intelligence:view',
    ],
    viewer: ['claims:view', 'findings:view', 'intelligence:view'],
  };

  const permissions = rolePermissions[role] || [];

  if (permissions.includes('*')) {
    return true;
  }

  if (permissions.includes(permission)) {
    return true;
  }

  return false;
}

/**
 * Verify JWT access token
 */
function verifyAccessToken(token: string): JWTPayload {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET not properly configured');
  }

  try {
    return jwt.verify(token, secret) as JWTPayload;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new UnauthorizedError('Token has expired');
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new UnauthorizedError('Invalid token');
    }
    throw error;
  }
}
