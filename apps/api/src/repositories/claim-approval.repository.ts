import { getDatabase } from '@hrip/database';
import { generateId } from '@hrip/shared';
import type { Knex } from 'knex';

export interface ClaimApprovalRecord {
  id: string;
  claim_id: string;
  tenant_id: string;
  approval_status:
    | 'DRAFT'
    | 'SUBMITTED_FOR_APPROVAL'
    | 'APPROVED'
    | 'REJECTED'
    | 'WITHDRAWN'
    | 'RESUBMITTED';
  requested_by: string;
  requested_at: Date;
  reviewed_by?: string;
  reviewed_at?: Date;
  approval_reason?: string;
  rejection_reason?: string;
  approval_comments?: any;
  approved_changes?: any;
  requires_corrections: boolean;
  required_corrections?: any;
  submitted_at?: Date;
  submission_status?: string;
  clearinghouse_reference?: string;
  submission_response?: any;
  approval_history?: any;
  created_at: Date;
  updated_at: Date;
}

export interface ClaimApprovalInput {
  claim_id: string;
  tenant_id: string;
  requested_by: string;
  approval_reason?: string;
}

export class ClaimApprovalRepository {
  private db: Knex;

  constructor() {
    this.db = getDatabase();
  }

  async create(input: ClaimApprovalInput): Promise<ClaimApprovalRecord> {
    const id = generateId();
    const now = new Date();

    const result = await this.db('claim_approvals')
      .insert({
        id,
        claim_id: input.claim_id,
        tenant_id: input.tenant_id,
        approval_status: 'DRAFT',
        requested_by: input.requested_by,
        requested_at: now,
        approval_reason: input.approval_reason,
        requires_corrections: false,
        created_at: now,
        updated_at: now,
      })
      .returning('*');

    return this.formatRecord(result[0]);
  }

  async findByClaimId(claimId: string): Promise<ClaimApprovalRecord | null> {
    const record = await this.db('claim_approvals')
      .where('claim_id', claimId)
      .orderBy('created_at', 'desc')
      .first();

    if (!record) return null;
    return this.formatRecord(record);
  }

  async findById(id: string): Promise<ClaimApprovalRecord | null> {
    const record = await this.db('claim_approvals').where('id', id).first();
    if (!record) return null;
    return this.formatRecord(record);
  }

  async listByTenant(
    tenantId: string,
    options?: {
      approvalStatus?: string;
      requestedBy?: string;
      reviewedBy?: string;
      limit?: number;
      offset?: number;
    }
  ): Promise<ClaimApprovalRecord[]> {
    let query = this.db('claim_approvals').where('tenant_id', tenantId);

    if (options?.approvalStatus) {
      query = query.where('approval_status', options.approvalStatus);
    }

    if (options?.requestedBy) {
      query = query.where('requested_by', options.requestedBy);
    }

    if (options?.reviewedBy) {
      query = query.where('reviewed_by', options.reviewedBy);
    }

    const limit = options?.limit || 50;
    const offset = options?.offset || 0;

    const records = await query
      .orderBy('requested_at', 'desc')
      .limit(limit)
      .offset(offset);

    return records.map((r) => this.formatRecord(r));
  }

  async submitForApproval(claimId: string): Promise<ClaimApprovalRecord | null> {
    const result = await this.db('claim_approvals')
      .where('claim_id', claimId)
      .update({
        approval_status: 'SUBMITTED_FOR_APPROVAL',
        updated_at: new Date(),
      })
      .returning('*');

    if (result.length === 0) return null;
    return this.formatRecord(result[0]);
  }

  async approveWithChanges(
    claimId: string,
    reviewedBy: string,
    approvalReason: string,
    approvedChanges?: any,
    requiresCorrections: boolean = false,
    requiredCorrections?: any
  ): Promise<ClaimApprovalRecord | null> {
    const now = new Date();

    const result = await this.db('claim_approvals')
      .where('claim_id', claimId)
      .update({
        approval_status: 'APPROVED',
        reviewed_by: reviewedBy,
        reviewed_at: now,
        approval_reason: approvalReason,
        approved_changes: approvedChanges ? JSON.stringify(approvedChanges) : null,
        requires_corrections: requiresCorrections,
        required_corrections: requiredCorrections ? JSON.stringify(requiredCorrections) : null,
        updated_at: now,
      })
      .returning('*');

    if (result.length === 0) return null;
    return this.formatRecord(result[0]);
  }

  async reject(
    claimId: string,
    reviewedBy: string,
    rejectionReason: string
  ): Promise<ClaimApprovalRecord | null> {
    const now = new Date();

    const result = await this.db('claim_approvals')
      .where('claim_id', claimId)
      .update({
        approval_status: 'REJECTED',
        reviewed_by: reviewedBy,
        reviewed_at: now,
        rejection_reason: rejectionReason,
        updated_at: now,
      })
      .returning('*');

    if (result.length === 0) return null;
    return this.formatRecord(result[0]);
  }

  async recordSubmission(
    claimId: string,
    clearinghouse_reference: string,
    submissionStatus: string
  ): Promise<ClaimApprovalRecord | null> {
    const result = await this.db('claim_approvals')
      .where('claim_id', claimId)
      .update({
        submitted_at: new Date(),
        submission_status: submissionStatus,
        clearinghouse_reference,
        updated_at: new Date(),
      })
      .returning('*');

    if (result.length === 0) return null;
    return this.formatRecord(result[0]);
  }

  async recordSubmissionResponse(
    claimId: string,
    response: any
  ): Promise<ClaimApprovalRecord | null> {
    const result = await this.db('claim_approvals')
      .where('claim_id', claimId)
      .update({
        submission_response: JSON.stringify(response),
        updated_at: new Date(),
      })
      .returning('*');

    if (result.length === 0) return null;
    return this.formatRecord(result[0]);
  }

  async addComment(
    claimId: string,
    comment: string,
    author: string
  ): Promise<ClaimApprovalRecord | null> {
    const record = await this.findByClaimId(claimId);
    if (!record) return null;

    const comments = record.approval_comments || [];
    comments.push({
      author,
      comment,
      createdAt: new Date(),
    });

    const result = await this.db('claim_approvals')
      .where('claim_id', claimId)
      .update({
        approval_comments: JSON.stringify(comments),
        updated_at: new Date(),
      })
      .returning('*');

    if (result.length === 0) return null;
    return this.formatRecord(result[0]);
  }

  async getApprovalStats(tenantId: string): Promise<{
    pending: number;
    approved: number;
    rejected: number;
    submitted: number;
  }> {
    const records = await this.db('claim_approvals').where('tenant_id', tenantId);

    return {
      pending: records.filter((r) => r.approval_status === 'SUBMITTED_FOR_APPROVAL').length,
      approved: records.filter((r) => r.approval_status === 'APPROVED').length,
      rejected: records.filter((r) => r.approval_status === 'REJECTED').length,
      submitted: records.filter((r) => r.submission_status === 'SENT').length,
    };
  }

  private formatRecord(row: any): ClaimApprovalRecord {
    return {
      id: row.id,
      claim_id: row.claim_id,
      tenant_id: row.tenant_id,
      approval_status: row.approval_status,
      requested_by: row.requested_by,
      requested_at: row.requested_at,
      reviewed_by: row.reviewed_by,
      reviewed_at: row.reviewed_at,
      approval_reason: row.approval_reason,
      rejection_reason: row.rejection_reason,
      approval_comments: row.approval_comments ? JSON.parse(row.approval_comments) : undefined,
      approved_changes: row.approved_changes ? JSON.parse(row.approved_changes) : undefined,
      requires_corrections: row.requires_corrections,
      required_corrections: row.required_corrections ? JSON.parse(row.required_corrections) : undefined,
      submitted_at: row.submitted_at,
      submission_status: row.submission_status,
      clearinghouse_reference: row.clearinghouse_reference,
      submission_response: row.submission_response ? JSON.parse(row.submission_response) : undefined,
      approval_history: row.approval_history ? JSON.parse(row.approval_history) : undefined,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }
}

export function getClaimApprovalRepository(): ClaimApprovalRepository {
  return new ClaimApprovalRepository();
}
