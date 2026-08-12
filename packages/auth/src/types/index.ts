export type UserRole = 'admin' | 'manager' | 'analyst';

export interface JWTPayload {
  userId: string;
  email: string;
  tenantId: string;
  role: UserRole;
  iat: number;
  exp: number;
}

export interface RefreshTokenPayload {
  userId: string;
  tenantId: string;
  iat: number;
  exp: number;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface AuthContext {
  userId: string;
  email: string;
  tenantId: string;
  role: UserRole;
}

export interface PermissionCheck {
  resource: string;
  action: string;
  context?: Record<string, unknown>;
}

export interface RBACPolicy {
  role: UserRole;
  permissions: string[];
  restrictions?: Record<string, unknown>;
}
