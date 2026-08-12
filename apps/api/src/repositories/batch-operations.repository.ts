import { getDatabase } from '@hrip/database';
import { generateId } from '@hrip/shared';
import type { Knex } from 'knex';

export interface BatchOperationRecord {
  id: string;
  tenant_id: string;
  created_by: string;
  operation_type:
    | 'BULK_ASSIGN'
    | 'BULK_UPDATE_STATUS'
    | 'BULK_APPROVE'
    | 'BULK_REJECT'
    | 'BULK_SUBMIT'
    | 'BULK_HOLD'
    | 'BULK_RELEASE';
  description?: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  total_count: number;
  processed_count: number;
  success_count: number;
  failure_count: number;
  filter_criteria: any;
  update_payload: any;
  results?: any;
  error_message?: string;
  failed_claims?: string[];
  started_at?: Date;
  completed_at?: Date;
  duration_seconds?: number;
  created_at: Date;
  updated_at: Date;
}

export interface BatchOperationInput {
  tenant_id: string;
  created_by: string;
  operation_type:
    | 'BULK_ASSIGN'
    | 'BULK_UPDATE_STATUS'
    | 'BULK_APPROVE'
    | 'BULK_REJECT'
    | 'BULK_SUBMIT'
    | 'BULK_HOLD'
    | 'BULK_RELEASE';
  description?: string;
  filter_criteria: any;
  update_payload: any;
  total_count: number;
}

export class BatchOperationsRepository {
  private db: Knex;

  constructor() {
    this.db = getDatabase();
  }

  async create(input: BatchOperationInput): Promise<BatchOperationRecord> {
    const id = generateId();
    const now = new Date();

    const result = await this.db('batch_operations')
      .insert({
        id,
        tenant_id: input.tenant_id,
        created_by: input.created_by,
        operation_type: input.operation_type,
        description: input.description,
        status: 'PENDING',
        total_count: input.total_count,
        processed_count: 0,
        success_count: 0,
        failure_count: 0,
        filter_criteria: JSON.stringify(input.filter_criteria),
        update_payload: JSON.stringify(input.update_payload),
        created_at: now,
        updated_at: now,
      })
      .returning('*');

    return this.formatRecord(result[0]);
  }

  async findById(id: string): Promise<BatchOperationRecord | null> {
    const record = await this.db('batch_operations').where('id', id).first();
    if (!record) return null;
    return this.formatRecord(record);
  }

  async listByTenant(
    tenantId: string,
    options?: {
      status?: string;
      operationType?: string;
      limit?: number;
      offset?: number;
    }
  ): Promise<BatchOperationRecord[]> {
    let query = this.db('batch_operations').where('tenant_id', tenantId);

    if (options?.status) {
      query = query.where('status', options.status);
    }

    if (options?.operationType) {
      query = query.where('operation_type', options.operationType);
    }

    const limit = options?.limit || 50;
    const offset = options?.offset || 0;

    const records = await query
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);

    return records.map((r) => this.formatRecord(r));
  }

  async updateStatus(
    id: string,
    status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'CANCELLED'
  ): Promise<BatchOperationRecord | null> {
    const updateData: any = {
      status,
      updated_at: new Date(),
    };

    if (status === 'IN_PROGRESS') {
      updateData.started_at = new Date();
    }

    if (status === 'COMPLETED' || status === 'FAILED') {
      const started = await this.db('batch_operations').where('id', id).select('started_at').first();
      if (started?.started_at) {
        const duration = Math.floor(
          (new Date().getTime() - new Date(started.started_at).getTime()) / 1000
        );
        updateData.duration_seconds = duration;
      }
      updateData.completed_at = new Date();
    }

    const result = await this.db('batch_operations')
      .where('id', id)
      .update(updateData)
      .returning('*');

    if (result.length === 0) return null;
    return this.formatRecord(result[0]);
  }

  async updateProgress(
    id: string,
    processedCount: number,
    successCount: number,
    failureCount: number
  ): Promise<BatchOperationRecord | null> {
    const result = await this.db('batch_operations')
      .where('id', id)
      .update({
        processed_count: processedCount,
        success_count: successCount,
        failure_count: failureCount,
        updated_at: new Date(),
      })
      .returning('*');

    if (result.length === 0) return null;
    return this.formatRecord(result[0]);
  }

  async addFailedClaim(id: string, claimId: string, error: string): Promise<void> {
    const record = await this.findById(id);
    if (!record) return;

    const failedClaims = record.failed_claims || [];
    failedClaims.push(`${claimId}: ${error}`);

    await this.db('batch_operations')
      .where('id', id)
      .update({
        failed_claims: JSON.stringify(failedClaims),
        updated_at: new Date(),
      });
  }

  async setResults(id: string, results: any, errorMessage?: string): Promise<BatchOperationRecord | null> {
    const result = await this.db('batch_operations')
      .where('id', id)
      .update({
        results: JSON.stringify(results),
        error_message: errorMessage,
        updated_at: new Date(),
      })
      .returning('*');

    if (result.length === 0) return null;
    return this.formatRecord(result[0]);
  }

  private formatRecord(row: any): BatchOperationRecord {
    return {
      id: row.id,
      tenant_id: row.tenant_id,
      created_by: row.created_by,
      operation_type: row.operation_type,
      description: row.description,
      status: row.status,
      total_count: row.total_count,
      processed_count: row.processed_count,
      success_count: row.success_count,
      failure_count: row.failure_count,
      filter_criteria: JSON.parse(row.filter_criteria || '{}'),
      update_payload: JSON.parse(row.update_payload || '{}'),
      results: row.results ? JSON.parse(row.results) : undefined,
      error_message: row.error_message,
      failed_claims: row.failed_claims ? JSON.parse(row.failed_claims) : undefined,
      started_at: row.started_at,
      completed_at: row.completed_at,
      duration_seconds: row.duration_seconds,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }
}

export function getBatchOperationsRepository(): BatchOperationsRepository {
  return new BatchOperationsRepository();
}
