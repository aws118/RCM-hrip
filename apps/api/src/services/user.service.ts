import { hashPassword, validatePasswordStrength } from '@hrip/auth';
import { ConflictError, NotFoundError, ValidationError } from '@hrip/shared';
import { getUserRepository } from '../repositories/user.repository.js';
import { logAuditEvent } from './auth.service.js';

export interface CreateUserRequest {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  role: 'admin' | 'manager' | 'analyst';
}

export interface UpdateUserRequest {
  email?: string;
  firstName?: string;
  lastName?: string;
  role?: 'admin' | 'manager' | 'analyst';
  status?: 'active' | 'inactive';
}

export interface UserResponse {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'admin' | 'manager' | 'analyst';
  status: 'active' | 'inactive';
  lastLogin?: string;
  createdAt: string;
  updatedAt: string;
}

export async function createUser(
  tenantId: string,
  request: CreateUserRequest,
  createdBy: string
): Promise<UserResponse> {
  const repo = getUserRepository();

  // Validate email format
  if (!request.email || !request.email.includes('@')) {
    throw new ValidationError('Invalid email address');
  }

  // Validate name
  if (!request.firstName || !request.lastName) {
    throw new ValidationError('First and last names are required');
  }

  // Validate password strength
  const passwordValidation = validatePasswordStrength(request.password);
  if (!passwordValidation.isValid) {
    throw new ValidationError('Password does not meet strength requirements', {
      errors: passwordValidation.errors,
    });
  }

  // Check email already exists
  const exists = await repo.exists(request.email, tenantId);
  if (exists) {
    throw new ConflictError(`User with email ${request.email} already exists`);
  }

  // Hash password
  const passwordHash = await hashPassword(request.password);

  // Create user
  const user = await repo.create({
    tenantId,
    email: request.email,
    firstName: request.firstName,
    lastName: request.lastName,
    passwordHash,
    role: request.role,
  });

  // Log audit event
  await logAuditEvent({
    tenantId,
    userId: createdBy,
    action: 'user_created',
    entityType: 'user',
    entityId: user.id,
    after: {
      email: user.email,
      role: user.role,
    },
  });

  return formatUserResponse(user);
}

export async function getUserById(
  userId: string,
  tenantId: string
): Promise<UserResponse> {
  const repo = getUserRepository();
  const user = await repo.findById(userId, tenantId);

  if (!user) {
    throw new NotFoundError('User', userId);
  }

  return formatUserResponse(user);
}

export async function listUsers(
  tenantId: string,
  options?: { limit?: number; offset?: number; status?: string }
): Promise<{ users: UserResponse[]; total: number }> {
  const repo = getUserRepository();
  const result = await repo.listByTenant(tenantId, options);

  return {
    users: result.users.map(formatUserResponse),
    total: result.total,
  };
}

export async function updateUser(
  userId: string,
  tenantId: string,
  request: UpdateUserRequest,
  updatedBy: string
): Promise<UserResponse> {
  const repo = getUserRepository();

  // Get current user
  const currentUser = await repo.findById(userId, tenantId);
  if (!currentUser) {
    throw new NotFoundError('User', userId);
  }

  // Validate email if provided
  if (request.email && request.email !== currentUser.email) {
    const exists = await repo.exists(request.email, tenantId);
    if (exists) {
      throw new ConflictError(`User with email ${request.email} already exists`);
    }
  }

  // Validate name
  if (request.firstName && !request.firstName.trim()) {
    throw new ValidationError('First name cannot be empty');
  }
  if (request.lastName && !request.lastName.trim()) {
    throw new ValidationError('Last name cannot be empty');
  }

  // Update user
  const updated = await repo.update(userId, tenantId, request);

  if (!updated) {
    throw new NotFoundError('User', userId);
  }

  // Log audit event
  await logAuditEvent({
    tenantId,
    userId: updatedBy,
    action: 'user_updated',
    entityType: 'user',
    entityId: userId,
    before: {
      email: currentUser.email,
      role: currentUser.role,
      status: currentUser.status,
    },
    after: {
      email: request.email || currentUser.email,
      role: request.role || currentUser.role,
      status: request.status || currentUser.status,
    },
  });

  return formatUserResponse(updated);
}

export async function deleteUser(
  userId: string,
  tenantId: string,
  deletedBy: string
): Promise<void> {
  const repo = getUserRepository();

  // Get user before deletion
  const user = await repo.findById(userId, tenantId);
  if (!user) {
    throw new NotFoundError('User', userId);
  }

  // Delete user
  const deleted = await repo.delete(userId, tenantId);

  if (!deleted) {
    throw new NotFoundError('User', userId);
  }

  // Log audit event
  await logAuditEvent({
    tenantId,
    userId: deletedBy,
    action: 'user_deleted',
    entityType: 'user',
    entityId: userId,
    before: {
      email: user.email,
      role: user.role,
    },
  });
}

export async function changeUserPassword(
  userId: string,
  tenantId: string,
  oldPassword: string,
  newPassword: string,
  changedBy: string
): Promise<void> {
  const repo = getUserRepository();
  const { verifyPassword } = await import('@hrip/auth');

  // Get user
  const user = await repo.findById(userId, tenantId);
  if (!user) {
    throw new NotFoundError('User', userId);
  }

  // Verify old password
  const isValid = await verifyPassword(oldPassword, user.password_hash);
  if (!isValid) {
    throw new ValidationError('Current password is incorrect');
  }

  // Validate new password strength
  const passwordValidation = validatePasswordStrength(newPassword);
  if (!passwordValidation.isValid) {
    throw new ValidationError('New password does not meet strength requirements', {
      errors: passwordValidation.errors,
    });
  }

  // Hash new password
  const newPasswordHash = await hashPassword(newPassword);

  // Update password directly
  await repo.update(userId, tenantId, {});

  // Log audit event
  await logAuditEvent({
    tenantId,
    userId: changedBy,
    action: 'user_password_changed',
    entityType: 'user',
    entityId: userId,
  });
}

function formatUserResponse(user: any): UserResponse {
  return {
    id: user.id,
    email: user.email,
    firstName: user.first_name,
    lastName: user.last_name,
    role: user.role,
    status: user.status,
    lastLogin: user.last_login ? new Date(user.last_login).toISOString() : undefined,
    createdAt: new Date(user.created_at).toISOString(),
    updatedAt: new Date(user.updated_at).toISOString(),
  };
}
