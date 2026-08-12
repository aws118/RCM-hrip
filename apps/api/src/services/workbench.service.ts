import { NotFoundError, ValidationError } from '@hrip/shared';
import { getClaimQueueRepository } from '../repositories/claim-queue.repository.js';
import { getBatchOperationsRepository } from '../repositories/batch-operations.repository.js';
import { getClaimApprovalRepository } from '../repositories/claim-approval.repository.js';
import { getClaimRepository } from '../repositories/claim.repository.js';
import { logAuditEvent } from './auth.service.js';

export interface QueueItem {
  id: string;
  claimId: string;
  queueStatus: string;
  priorityLevel: string;
  assignedTo?: string;
  workflowStatus: string;
  slaDueAt?: string;
  slaBreach: boolean;
  reviewCount: number;
  correctionCount: number;
}

export interface WorkbenchQueue {
  items: QueueItem[];
  total: number;
  stats: {
    pending: number;
    assigned: number;
    inProgress: number;
    onHold: number;
    completed: number;
    slaBreach: number;
  };
}

export async function getWorkbenchQueue(
  tenantId: string,
  options?: {
    status?: string;
    assignedTo?: string;
    priorityLevel?: string;
    limit?: number;
    offset?: number;
  }
): Promise<WorkbenchQueue> {
  const queueRepo = getClaimQueueRepository();

  const items = await queueRepo.listByTenant(tenantId, {
    queueStatus: options?.status,
    assignedTo: options?.assignedTo,
    priorityLevel: options?.priorityLevel,
    limit: options?.limit,
    offset: options?.offset,
  });

  const stats = await queueRepo.getQueueStats(tenantId);

  return {
    items: items.map((item) => ({
      id: item.id,
      claimId: item.claim_id,
      queueStatus: item.queue_status,
      priorityLevel: item.priority_level,
      assignedTo: item.assigned_to,
      workflowStatus: item.workflow_status,
      slaDueAt: item.sla_due_at?.toISOString(),
      slaBreach: item.sla_breached,
      reviewCount: item.review_count,
      correctionCount: item.correction_count,
    })),
    total: stats.total,
    stats: {
      pending: stats.pending,
      assigned: stats.assigned,
      inProgress: stats.inProgress,
      onHold: stats.onHold,
      completed: stats.completed,
      slaBreach: stats.slaBreach,
    },
  };
}

export async function assignClaimToUser(
  claimId: string,
  tenantId: string,
  assignedTo: string,
  assignedBy: string
): Promise<void> {
  const claimRepo = getClaimRepository();
  const queueRepo = getClaimQueueRepository();

  // Verify claim exists
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  // Get or create queue item
  let queueItem = await queueRepo.findByClaimId(claimId);
  if (!queueItem) {
    queueItem = await queueRepo.create({
      claim_id: claimId,
      tenant_id: tenantId,
      priority_level: 'NORMAL',
    });
  }

  // Assign to user
  await queueRepo.assignClaim(claimId, assignedTo, assignedBy);
  await claimRepo.assignClaim(claimId, tenantId, assignedTo);

  // Log audit
  await logAuditEvent({
    tenantId,
    userId: assignedBy,
    action: 'claim_assigned',
    entityType: 'claim',
    entityId: claimId,
    after: {
      assignedTo,
    },
  });
}

export async function reassignClaim(
  claimId: string,
  tenantId: string,
  newAssignedTo: string,
  reassignedBy: string
): Promise<void> {
  const claimRepo = getClaimRepository();
  const queueRepo = getClaimQueueRepository();

  // Verify claim exists
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  // Reassign
  await queueRepo.reassignClaim(claimId, newAssignedTo, reassignedBy);
  await claimRepo.assignClaim(claimId, tenantId, newAssignedTo);

  // Log audit
  await logAuditEvent({
    tenantId,
    userId: reassignedBy,
    action: 'claim_reassigned',
    entityType: 'claim',
    entityId: claimId,
    after: {
      newAssignedTo,
    },
  });
}

export async function updateClaimWorkflowStatus(
  claimId: string,
  tenantId: string,
  status: string,
  userId: string
): Promise<void> {
  const claimRepo = getClaimRepository();
  const queueRepo = getClaimQueueRepository();

  // Verify claim exists
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  // Update status
  await queueRepo.updateWorkflowStatus(claimId, status);

  // Map queue status based on workflow status
  let queueStatus = 'PENDING';
  if (status === 'UNDER_REVIEW') queueStatus = 'IN_PROGRESS';
  if (status === 'NEEDS_CORRECTION') queueStatus = 'PENDING';
  if (status === 'READY_FOR_APPROVAL') queueStatus = 'ASSIGNED';
  if (status === 'APPROVED' || status === 'SUBMITTED') queueStatus = 'COMPLETED';

  await queueRepo.updateQueueStatus(claimId, queueStatus as any);

  // Log audit
  await logAuditEvent({
    tenantId,
    userId,
    action: 'workflow_status_updated',
    entityType: 'claim',
    entityId: claimId,
    after: {
      workflowStatus: status,
    },
  });
}

export async function holdClaim(
  claimId: string,
  tenantId: string,
  reason: string,
  userId: string
): Promise<void> {
  const claimRepo = getClaimRepository();
  const queueRepo = getClaimQueueRepository();

  // Verify claim exists
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  await queueRepo.holdClaim(claimId, reason);

  // Log audit
  await logAuditEvent({
    tenantId,
    userId,
    action: 'claim_held',
    entityType: 'claim',
    entityId: claimId,
    after: {
      reason,
    },
  });
}

export async function releaseClaim(
  claimId: string,
  tenantId: string,
  userId: string
): Promise<void> {
  const claimRepo = getClaimRepository();
  const queueRepo = getClaimQueueRepository();

  // Verify claim exists
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  await queueRepo.releaseClaim(claimId);

  // Log audit
  await logAuditEvent({
    tenantId,
    userId,
    action: 'claim_released',
    entityType: 'claim',
    entityId: claimId,
  });
}

export async function requestClaimApproval(
  claimId: string,
  tenantId: string,
  requestedBy: string,
  reason?: string
): Promise<void> {
  const claimRepo = getClaimRepository();
  const approvalRepo = getClaimApprovalRepository();

  // Verify claim exists
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  // Create or update approval record
  let approval = await approvalRepo.findByClaimId(claimId);
  if (!approval) {
    approval = await approvalRepo.create({
      claim_id: claimId,
      tenant_id: tenantId,
      requested_by: requestedBy,
      approval_reason: reason,
    });
  }

  await approvalRepo.submitForApproval(claimId);

  // Log audit
  await logAuditEvent({
    tenantId,
    userId: requestedBy,
    action: 'approval_requested',
    entityType: 'claim',
    entityId: claimId,
  });
}

export async function approveClaim(
  claimId: string,
  tenantId: string,
  reviewedBy: string,
  approvalReason: string,
  requiresCorrections?: boolean,
  requiredCorrections?: any
): Promise<void> {
  const claimRepo = getClaimRepository();
  const approvalRepo = getClaimApprovalRepository();
  const queueRepo = getClaimQueueRepository();

  // Verify claim exists
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  // Approve
  await approvalRepo.approveWithChanges(
    claimId,
    reviewedBy,
    approvalReason,
    undefined,
    requiresCorrections || false,
    requiredCorrections
  );

  if (!requiresCorrections) {
    await queueRepo.updateWorkflowStatus(claimId, 'APPROVED');
  }

  // Log audit
  await logAuditEvent({
    tenantId,
    userId: reviewedBy,
    action: 'claim_approved',
    entityType: 'claim',
    entityId: claimId,
    after: {
      requiresCorrections,
    },
  });
}

export async function rejectClaim(
  claimId: string,
  tenantId: string,
  reviewedBy: string,
  rejectionReason: string
): Promise<void> {
  const claimRepo = getClaimRepository();
  const approvalRepo = getClaimApprovalRepository();
  const queueRepo = getClaimQueueRepository();

  // Verify claim exists
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  // Reject
  await approvalRepo.reject(claimId, reviewedBy, rejectionReason);
  await queueRepo.updateWorkflowStatus(claimId, 'NEEDS_CORRECTION');

  // Log audit
  await logAuditEvent({
    tenantId,
    userId: reviewedBy,
    action: 'claim_rejected',
    entityType: 'claim',
    entityId: claimId,
    after: {
      rejectionReason,
    },
  });
}

export async function executeBulkOperation(
  tenantId: string,
  operationType: string,
  filterCriteria: any,
  updatePayload: any,
  createdBy: string
): Promise<string> {
  const batchRepo = getBatchOperationsRepository();
  const claimRepo = getClaimRepository();
  const queueRepo = getClaimQueueRepository();

  // Build query based on filter criteria
  const claims = await claimRepo.listByTenant(tenantId);

  // Create batch operation record
  const batchOp = await batchRepo.create({
    tenant_id: tenantId,
    created_by: createdBy,
    operation_type: operationType as any,
    filter_criteria: filterCriteria,
    update_payload: updatePayload,
    total_count: claims.claims?.length || 0,
  });

  // Mark as in progress
  await batchRepo.updateStatus(batchOp.id, 'IN_PROGRESS');

  // Execute operation
  let successCount = 0;
  let failureCount = 0;

  for (const claim of claims.claims || []) {
    try {
      switch (operationType) {
        case 'BULK_ASSIGN':
          await queueRepo.assignClaim(claim.id, updatePayload.assignedTo, createdBy);
          successCount++;
          break;

        case 'BULK_UPDATE_STATUS':
          await queueRepo.updateQueueStatus(claim.id, updatePayload.status);
          successCount++;
          break;

        case 'BULK_HOLD':
          await queueRepo.holdClaim(claim.id, updatePayload.reason);
          successCount++;
          break;

        case 'BULK_RELEASE':
          await queueRepo.releaseClaim(claim.id);
          successCount++;
          break;

        default:
          throw new ValidationError(`Unknown operation type: ${operationType}`);
      }
    } catch (error) {
      failureCount++;
      await batchRepo.addFailedClaim(
        batchOp.id,
        claim.id,
        (error as any).message || 'Unknown error'
      );
    }
  }

  // Update batch operation status
  await batchRepo.updateProgress(batchOp.id, successCount + failureCount, successCount, failureCount);
  await batchRepo.updateStatus(batchOp.id, failureCount > 0 ? 'COMPLETED' : 'COMPLETED');

  // Log audit
  await logAuditEvent({
    tenantId,
    userId: createdBy,
    action: 'bulk_operation_executed',
    entityType: 'batch_operation',
    entityId: batchOp.id,
    after: {
      operationType,
      successCount,
      failureCount,
    },
  });

  return batchOp.id;
}
