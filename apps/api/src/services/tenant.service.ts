import { ConflictError, NotFoundError, ValidationError } from '@hrip/shared';
import { getTenantRepository } from '../repositories/tenant.repository.js';
import { getUserRepository } from '../repositories/user.repository.js';
import { logAuditEvent } from './auth.service.js';

export interface CreateTenantRequest {
  name: string;
}

export interface UpdateTenantRequest {
  name?: string;
  status?: 'active' | 'inactive';
}

export interface TenantResponse {
  id: string;
  name: string;
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

export async function createTenant(
  request: CreateTenantRequest,
  createdBy: string
): Promise<TenantResponse> {
  const tenantRepo = getTenantRepository();

  // Validate name
  if (!request.name || !request.name.trim()) {
    throw new ValidationError('Tenant name is required');
  }

  // Check name already exists
  const exists = await tenantRepo.exists(request.name);
  if (exists) {
    throw new ConflictError(`Tenant with name ${request.name} already exists`);
  }

  // Create tenant
  const tenant = await tenantRepo.create(request.name);

  // Log audit event
  await logAuditEvent({
    tenantId: tenant.id,
    userId: createdBy,
    action: 'tenant_created',
    entityType: 'tenant',
    entityId: tenant.id,
    after: {
      name: tenant.name,
    },
  });

  return formatTenantResponse(tenant);
}

export async function getTenantById(id: string): Promise<TenantResponse> {
  const tenantRepo = getTenantRepository();
  const tenant = await tenantRepo.findById(id);

  if (!tenant) {
    throw new NotFoundError('Tenant', id);
  }

  return formatTenantResponse(tenant);
}

export async function listTenants(options?: {
  limit?: number;
  offset?: number;
}): Promise<{ tenants: TenantResponse[]; total: number }> {
  const tenantRepo = getTenantRepository();
  const result = await tenantRepo.list(options);

  return {
    tenants: result.tenants.map(formatTenantResponse),
    total: result.total,
  };
}

export async function updateTenant(
  id: string,
  request: UpdateTenantRequest,
  updatedBy: string
): Promise<TenantResponse> {
  const tenantRepo = getTenantRepository();

  // Get current tenant
  const currentTenant = await tenantRepo.findById(id);
  if (!currentTenant) {
    throw new NotFoundError('Tenant', id);
  }

  // Validate name if provided
  if (request.name && request.name !== currentTenant.name) {
    const exists = await tenantRepo.exists(request.name);
    if (exists) {
      throw new ConflictError(`Tenant with name ${request.name} already exists`);
    }
  }

  // Update tenant
  const updated = await tenantRepo.update(id, {
    name: request.name,
    status: request.status,
  });

  if (!updated) {
    throw new NotFoundError('Tenant', id);
  }

  // Log audit event
  await logAuditEvent({
    tenantId: id,
    userId: updatedBy,
    action: 'tenant_updated',
    entityType: 'tenant',
    entityId: id,
    before: {
      name: currentTenant.name,
      status: currentTenant.status,
    },
    after: {
      name: request.name || currentTenant.name,
      status: request.status || currentTenant.status,
    },
  });

  return formatTenantResponse(updated);
}

export async function deleteTenant(id: string, deletedBy: string): Promise<void> {
  const tenantRepo = getTenantRepository();
  const userRepo = getUserRepository();

  // Get tenant before deletion
  const tenant = await tenantRepo.findById(id);
  if (!tenant) {
    throw new NotFoundError('Tenant', id);
  }

  // Check if tenant has users
  const { users, total } = await userRepo.listByTenant(id, { limit: 1 });
  if (total > 0) {
    throw new ValidationError('Cannot delete tenant with existing users');
  }

  // Delete tenant
  const deleted = await tenantRepo.delete(id);

  if (!deleted) {
    throw new NotFoundError('Tenant', id);
  }

  // Log audit event
  await logAuditEvent({
    tenantId: id,
    userId: deletedBy,
    action: 'tenant_deleted',
    entityType: 'tenant',
    entityId: id,
    before: {
      name: tenant.name,
    },
  });
}

function formatTenantResponse(tenant: any): TenantResponse {
  return {
    id: tenant.id,
    name: tenant.name,
    status: tenant.status,
    createdAt: new Date(tenant.created_at).toISOString(),
    updatedAt: new Date(tenant.updated_at).toISOString(),
  };
}
