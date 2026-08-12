import type { UserRole } from '../types/index.js';
import { PermissionDeniedError } from '../errors/index.js';

// Permission definitions
export const PERMISSIONS = {
  // Claims permissions
  'claims:view': 'View claims',
  'claims:create': 'Create claims',
  'claims:edit': 'Edit claims (soft corrections)',
  'claims:submit': 'Submit claims for processing',
  'claims:assign': 'Assign claims to users',
  'claims:delete': 'Delete claims',

  // Findings permissions
  'findings:view': 'View validation findings',

  // Rules permissions
  'rules:view': 'View validation rules',
  'rules:create': 'Create validation rules',
  'rules:edit': 'Edit validation rules',
  'rules:delete': 'Delete validation rules',

  // Queue permissions
  'queue:view': 'View work queue',
  'queue:manage': 'Manage work queue',

  // Integration permissions
  'integrations:view': 'View integration status',
  'integrations:manage': 'Manage integrations',

  // Payer permissions
  'payers:view': 'View payers',
  'payers:manage': 'Manage payers',

  // User management
  'users:view': 'View users',
  'users:create': 'Create users',
  'users:edit': 'Edit users',
  'users:delete': 'Delete users',

  // Audit permissions
  'audit:view': 'View audit logs',
};

// Role-based permissions
export const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  analyst: [
    'claims:view',
    'claims:create',
    'claims:edit',
    'findings:view',
    'queue:view',
    'rules:view',
    'payers:view',
  ],
  manager: [
    'claims:view',
    'claims:create',
    'claims:edit',
    'claims:submit',
    'claims:assign',
    'findings:view',
    'queue:view',
    'queue:manage',
    'rules:view',
    'rules:create',
    'rules:edit',
    'payers:view',
    'users:view',
    'audit:view',
  ],
  admin: [
    // All permissions
    'claims:view',
    'claims:create',
    'claims:edit',
    'claims:submit',
    'claims:assign',
    'claims:delete',
    'findings:view',
    'queue:view',
    'queue:manage',
    'rules:view',
    'rules:create',
    'rules:edit',
    'rules:delete',
    'integrations:view',
    'integrations:manage',
    'payers:view',
    'payers:manage',
    'users:view',
    'users:create',
    'users:edit',
    'users:delete',
    'audit:view',
  ],
};

export function hasPermission(role: UserRole, permission: string): boolean {
  const permissions = ROLE_PERMISSIONS[role] || [];
  return permissions.includes(permission);
}

export function requirePermission(
  role: UserRole,
  permission: string
): void {
  if (!hasPermission(role, permission)) {
    throw new PermissionDeniedError('resource', permission);
  }
}

export function getPermissions(role: UserRole): string[] {
  return ROLE_PERMISSIONS[role] || [];
}

export function getPermissionDescription(permission: string): string {
  return PERMISSIONS[permission as keyof typeof PERMISSIONS] || 'Unknown permission';
}

export interface ResourceOwnershipContext {
  userId: string;
  tenantId: string;
  resourceTenantId: string;
  resourceOwnerId?: string;
}

export function checkResourceAccess(context: ResourceOwnershipContext): boolean {
  // Must be in same tenant
  if (context.tenantId !== context.resourceTenantId) {
    return false;
  }

  // If resource has owner, user must be owner or admin
  if (context.resourceOwnerId && context.resourceOwnerId !== context.userId) {
    return false;
  }

  return true;
}

export function requireResourceAccess(context: ResourceOwnershipContext): void {
  if (!checkResourceAccess(context)) {
    throw new PermissionDeniedError('resource', 'access');
  }
}
