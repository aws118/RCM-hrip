import { getDatabase } from '@hrip/database';
import {
  verifyPassword,
  generateTokenPair,
  verifyRefreshToken,
  generateAccessToken,
  InvalidCredentialsError,
  UserNotFoundError,
  UserInactiveError,
} from '@hrip/auth';
import { generateId } from '@hrip/shared';
import type { TokenPair, JWTPayload } from '@hrip/auth';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  data?: {
    user: {
      id: string;
      email: string;
      firstName: string;
      lastName: string;
      role: string;
      tenantId: string;
    };
    tokens: TokenPair;
  };
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export async function loginUser(request: LoginRequest): Promise<LoginResponse> {
  const { email, password } = request;

  const db = getDatabase();

  // Find user
  const user = await db('users').where('email', email).first();

  // Use generic error for both missing and inactive users to prevent email enumeration
  if (!user || user.status !== 'active') {
    throw new InvalidCredentialsError('Invalid email or password');
  }

  // Verify password
  const passwordValid = await verifyPassword(password, user.password_hash);

  if (!passwordValid) {
    throw new InvalidCredentialsError('Invalid email or password');
  }

  // Update last login
  await db('users')
    .where('id', user.id)
    .update({
      last_login: new Date(),
      updated_at: new Date(),
    });

  // Generate tokens
  const tokens = generateTokenPair({
    userId: user.id,
    email: user.email,
    tenantId: user.tenant_id,
    role: user.role,
  });

  // Log audit
  await logAuditEvent({
    tenantId: user.tenant_id,
    userId: user.id,
    action: 'login',
    entityType: 'user',
    entityId: user.id,
    after: { email: user.email },
  });

  return {
    success: true,
    data: {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
        tenantId: user.tenant_id,
      },
      tokens,
    },
  };
}

export async function refreshAccessToken(
  refreshToken: string
): Promise<{ accessToken: string; expiresIn: number }> {
  const payload = verifyRefreshToken(refreshToken);

  const db = getDatabase();

  // Verify user still exists and is active
  const user = await db('users')
    .where('id', payload.userId)
    .where('tenant_id', payload.tenantId)
    .first();

  if (!user) {
    throw new UserNotFoundError('Unknown user');
  }

  if (user.status !== 'active') {
    throw new UserInactiveError();
  }

  // Generate new access token
  const accessToken = generateAccessToken({
    userId: user.id,
    email: user.email,
    tenantId: user.tenant_id,
    role: user.role,
  });

  // Get expiry time
  const decoded = require('jsonwebtoken').decode(accessToken) as JWTPayload;
  const expiresIn = decoded.exp - decoded.iat;

  return {
    accessToken,
    expiresIn,
  };
}

export async function logoutUser(userId: string, tenantId: string): Promise<void> {
  const db = getDatabase();

  await logAuditEvent({
    tenantId,
    userId,
    action: 'logout',
    entityType: 'user',
    entityId: userId,
  });
}

interface AuditEventInput {
  tenantId: string;
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  reason?: string;
  ipAddress?: string;
}

export async function logAuditEvent(input: AuditEventInput): Promise<void> {
  const db = getDatabase();

  await db('audit_logs').insert({
    id: generateId(),
    tenant_id: input.tenantId,
    user_id: input.userId,
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId,
    before: input.before ? JSON.stringify(input.before) : null,
    after: input.after ? JSON.stringify(input.after) : null,
    reason: input.reason,
    ip_address: input.ipAddress,
    created_at: new Date(),
  });
}

export async function getUserWithTenant(userId: string) {
  const db = getDatabase();

  return db('users')
    .where('id', userId)
    .leftJoin('tenants', 'users.tenant_id', 'tenants.id')
    .select('users.*', 'tenants.name as tenant_name')
    .first();
}
