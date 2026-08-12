import { getDatabase } from '@hrip/database';
import { generateId } from '@hrip/shared';
import type { Knex } from 'knex';

export interface ClaimQueueRecord {
  id: string;
  claim_id: string;
  tenant_id: string;
  queue_status: 'PENDING' | 'ASSIGNED' | 'IN_PROGRESS' | 'HOLD' | 'COMPLETED' | 'ESCALATED';
  priority: number;
  priority_level: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  assigned_to?: string;
  assigned_at?: Date;
  assigned_by?: string;
  workflow_status: string;
  first_assigned_at?: Date;
  last_activity_at?: Date;
  sla_hours?: number;
  sla_due_at?: Date;
  sla_breached: boolean;
  reassignments: number;
  hold_count: number;
  notes?: string;
  metadata?: any;
  review_count: number;
  correction_count: number;
  total_time_seconds: number;
  created_at: Date;
  updated_at: Date;
  completed_at?: Date;
}

export interface ClaimQueueInput {
  claim_id: string;
  tenant_id: string;
  priority_level?: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  sla_hours?: number;
  notes?: string;
  metadata?: any;
}

export class ClaimQueueRepository {
  private db: Knex;

  constructor() {
    this.db = getDatabase();
  }

  async create(input: ClaimQueueInput): Promise<ClaimQueueRecord> {
    const id = generateId();
    const now = new Date();
    const priorityMap = { LOW: 0, NORMAL: 5, HIGH: 10, URGENT: 15 };
    const priority = priorityMap[input.priority_level || 'NORMAL'];

    const result = await this.db('claim_queue')
      .insert({
        id,
        claim_id: input.claim_id,
        tenant_id: input.tenant_id,
        queue_status: 'PENDING',
        priority,
        priority_level: input.priority_level || 'NORMAL',
        workflow_status: 'NEW',
        sla_hours: input.sla_hours,
        sla_due_at: input.sla_hours ? new Date(now.getTime() + input.sla_hours * 3600000) : null,
        sla_breached: false,
        reassignments: 0,
        hold_count: 0,
        notes: input.notes,
        metadata: input.metadata ? JSON.stringify(input.metadata) : null,
        review_count: 0,
        correction_count: 0,
        total_time_seconds: 0,
        created_at: now,
        updated_at: now,
      })
      .returning('*');

    return this.formatRecord(result[0]);
  }

  async findByClaimId(claimId: string): Promise<ClaimQueueRecord | null> {
    const record = await this.db('claim_queue').where('claim_id', claimId).first();
    if (!record) return null;
    return this.formatRecord(record);
  }

  async findById(id: string): Promise<ClaimQueueRecord | null> {
    const record = await this.db('claim_queue').where('id', id).first();
    if (!record) return null;
    return this.formatRecord(record);
  }

  async listByTenant(
    tenantId: string,
    options?: {
      queueStatus?: string;
      assignedTo?: string;
      priorityLevel?: string;
      workflowStatus?: string;
      slaBreach?: boolean;
      limit?: number;
      offset?: number;
      orderBy?: string;
    }
  ): Promise<ClaimQueueRecord[]> {
    let query = this.db('claim_queue').where('tenant_id', tenantId);

    if (options?.queueStatus) {
      query = query.where('queue_status', options.queueStatus);
    }

    if (options?.assignedTo) {
      query = query.where('assigned_to', options.assignedTo);
    }

    if (options?.priorityLevel) {
      query = query.where('priority_level', options.priorityLevel);
    }

    if (options?.workflowStatus) {
      query = query.where('workflow_status', options.workflowStatus);
    }

    if (options?.slaBreach !== undefined) {
      query = query.where('sla_breached', options.slaBreach);
    }

    const limit = options?.limit || 50;
    const offset = options?.offset || 0;

    let orderBy = 'priority DESC, created_at ASC';
    if (options?.orderBy) {
      orderBy = options.orderBy;
    }

    const records = await query
      .orderByRaw(orderBy)
      .limit(limit)
      .offset(offset);

    return records.map((r) => this.formatRecord(r));
  }

  async assignClaim(
    claimId: string,
    assignedTo: string,
    assignedBy: string
  ): Promise<ClaimQueueRecord | null> {
    const now = new Date();

    const result = await this.db('claim_queue')
      .where('claim_id', claimId)
      .update({
        assigned_to: assignedTo,
        assigned_by: assignedBy,
        assigned_at: now,
        queue_status: 'ASSIGNED',
        first_assigned_at: this.db.raw('COALESCE(first_assigned_at, ?)', [now]),
        last_activity_at: now,
        updated_at: now,
      })
      .returning('*');

    if (result.length === 0) return null;
    return this.formatRecord(result[0]);
  }

  async reassignClaim(
    claimId: string,
    newAssignedTo: string,
    reassignedBy: string
  ): Promise<ClaimQueueRecord | null> {
    const now = new Date();

    const result = await this.db('claim_queue')
      .where('claim_id', claimId)
      .update({
        assigned_to: newAssignedTo,
        assigned_by: reassignedBy,
        assigned_at: now,
        reassignments: this.db.raw('reassignments + 1'),
        last_activity_at: now,
        updated_at: now,
      })
      .returning('*');

    if (result.length === 0) return null;
    return this.formatRecord(result[0]);
  }

  async updateQueueStatus(
    claimId: string,
    status: 'PENDING' | 'ASSIGNED' | 'IN_PROGRESS' | 'HOLD' | 'COMPLETED' | 'ESCALATED'
  ): Promise<ClaimQueueRecord | null> {
    const now = new Date();
    const updateData: any = {
      queue_status: status,
      last_activity_at: now,
      updated_at: now,
    };

    if (status === 'IN_PROGRESS') {
      updateData.review_count = this.db.raw('review_count + 1');
    }

    if (status === 'COMPLETED') {
      updateData.completed_at = now;
    }

    const result = await this.db('claim_queue')
      .where('claim_id', claimId)
      .update(updateData)
      .returning('*');

    if (result.length === 0) return null;
    return this.formatRecord(result[0]);
  }

  async updateWorkflowStatus(
    claimId: string,
    status: string
  ): Promise<ClaimQueueRecord | null> {
    const result = await this.db('claim_queue')
      .where('claim_id', claimId)
      .update({
        workflow_status: status,
        last_activity_at: new Date(),
        updated_at: new Date(),
      })
      .returning('*');

    if (result.length === 0) return null;
    return this.formatRecord(result[0]);
  }

  async holdClaim(claimId: string, reason: string): Promise<ClaimQueueRecord | null> {
    const result = await this.db('claim_queue')
      .where('claim_id', claimId)
      .update({
        queue_status: 'HOLD',
        hold_count: this.db.raw('hold_count + 1'),
        notes: reason,
        last_activity_at: new Date(),
        updated_at: new Date(),
      })
      .returning('*');

    if (result.length === 0) return null;
    return this.formatRecord(result[0]);
  }

  async releaseClaim(claimId: string): Promise<ClaimQueueRecord | null> {
    const result = await this.db('claim_queue')
      .where('claim_id', claimId)
      .update({
        queue_status: 'PENDING',
        last_activity_at: new Date(),
        updated_at: new Date(),
      })
      .returning('*');

    if (result.length === 0) return null;
    return this.formatRecord(result[0]);
  }

  async checkAndMarkSLABreach(claimId: string): Promise<boolean> {
    const record = await this.findByClaimId(claimId);
    if (!record || !record.sla_due_at || record.sla_breached) {
      return false;
    }

    const now = new Date();
    if (now > record.sla_due_at && !record.sla_breached) {
      await this.db('claim_queue')
        .where('claim_id', claimId)
        .update({
          sla_breached: true,
          priority_level: 'URGENT',
          priority: 15,
          updated_at: now,
        });
      return true;
    }

    return false;
  }

  async getQueueStats(tenantId: string): Promise<{
    total: number;
    pending: number;
    assigned: number;
    inProgress: number;
    onHold: number;
    completed: number;
    slaBreach: number;
    avgReviewTime: number;
  }> {
    const records = await this.db('claim_queue').where('tenant_id', tenantId);

    return {
      total: records.length,
      pending: records.filter((r) => r.queue_status === 'PENDING').length,
      assigned: records.filter((r) => r.queue_status === 'ASSIGNED').length,
      inProgress: records.filter((r) => r.queue_status === 'IN_PROGRESS').length,
      onHold: records.filter((r) => r.queue_status === 'HOLD').length,
      completed: records.filter((r) => r.queue_status === 'COMPLETED').length,
      slaBreach: records.filter((r) => r.sla_breached).length,
      avgReviewTime: records.length > 0
        ? records.reduce((sum, r) => sum + (r.total_time_seconds || 0), 0) / records.length
        : 0,
    };
  }

  private formatRecord(row: any): ClaimQueueRecord {
    return {
      id: row.id,
      claim_id: row.claim_id,
      tenant_id: row.tenant_id,
      queue_status: row.queue_status,
      priority: row.priority,
      priority_level: row.priority_level,
      assigned_to: row.assigned_to,
      assigned_at: row.assigned_at,
      assigned_by: row.assigned_by,
      workflow_status: row.workflow_status,
      first_assigned_at: row.first_assigned_at,
      last_activity_at: row.last_activity_at,
      sla_hours: row.sla_hours,
      sla_due_at: row.sla_due_at,
      sla_breached: row.sla_breached,
      reassignments: row.reassignments,
      hold_count: row.hold_count,
      notes: row.notes,
      metadata: row.metadata ? JSON.parse(row.metadata) : undefined,
      review_count: row.review_count,
      correction_count: row.correction_count,
      total_time_seconds: row.total_time_seconds,
      created_at: row.created_at,
      updated_at: row.updated_at,
      completed_at: row.completed_at,
    };
  }
}

export function getClaimQueueRepository(): ClaimQueueRepository {
  return new ClaimQueueRepository();
}
