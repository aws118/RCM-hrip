import { getDatabase } from '@hrip/database';
import { generateId } from '@hrip/shared';
import type { Knex } from 'knex';

export interface DenialOutcomeRecord {
  id: string;
  claim_id: string;
  tenant_id: string;
  outcome_status: 'PAID' | 'DENIED' | 'PARTIAL_DENIAL' | 'APPEALED' | 'WITHDRAWN';
  denial_code?: string;
  denial_reason?: string;
  denial_details?: any;
  appealed: boolean;
  appeal_status?: 'PENDING' | 'IN_PROGRESS' | 'APPROVED' | 'DENIED' | 'RESOLVED';
  appeal_reason?: string;
  appeal_count: number;
  billed_amount?: number;
  paid_amount?: number;
  denied_amount?: number;
  submission_date?: Date;
  response_date?: Date;
  appeal_date?: Date;
  resolution_date?: Date;
  reported_by?: string;
  reported_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface DenialOutcomeInput {
  claim_id: string;
  tenant_id: string;
  outcome_status: 'PAID' | 'DENIED' | 'PARTIAL_DENIAL' | 'APPEALED' | 'WITHDRAWN';
  denial_code?: string;
  denial_reason?: string;
  denial_details?: any;
  billed_amount?: number;
  paid_amount?: number;
  denied_amount?: number;
  submission_date?: Date;
  response_date?: Date;
  reported_by?: string;
}

export class DenialOutcomeRepository {
  private db: Knex;

  constructor() {
    this.db = getDatabase();
  }

  async create(input: DenialOutcomeInput): Promise<DenialOutcomeRecord> {
    const id = generateId();
    const now = new Date();

    const result = await this.db('denial_outcomes')
      .insert({
        id,
        claim_id: input.claim_id,
        tenant_id: input.tenant_id,
        outcome_status: input.outcome_status,
        denial_code: input.denial_code,
        denial_reason: input.denial_reason,
        denial_details: input.denial_details ? JSON.stringify(input.denial_details) : null,
        appealed: false,
        appeal_count: 0,
        billed_amount: input.billed_amount,
        paid_amount: input.paid_amount,
        denied_amount: input.denied_amount,
        submission_date: input.submission_date,
        response_date: input.response_date,
        reported_by: input.reported_by,
        reported_at: input.reported_by ? now : null,
        created_at: now,
        updated_at: now,
      })
      .returning('*');

    return this.formatRecord(result[0]);
  }

  async findByClaimId(claimId: string): Promise<DenialOutcomeRecord | null> {
    const outcome = await this.db('denial_outcomes')
      .where('claim_id', claimId)
      .orderBy('created_at', 'desc')
      .first();

    if (!outcome) {
      return null;
    }

    return this.formatRecord(outcome);
  }

  async findById(id: string): Promise<DenialOutcomeRecord | null> {
    const outcome = await this.db('denial_outcomes').where('id', id).first();

    if (!outcome) {
      return null;
    }

    return this.formatRecord(outcome);
  }

  async listByTenant(
    tenantId: string,
    options?: {
      outcomeStatus?: string;
      minDate?: Date;
      maxDate?: Date;
      limit?: number;
      offset?: number;
    }
  ): Promise<DenialOutcomeRecord[]> {
    let query = this.db('denial_outcomes')
      .where('tenant_id', tenantId);

    if (options?.outcomeStatus) {
      query = query.where('outcome_status', options.outcomeStatus);
    }

    if (options?.minDate) {
      query = query.where('response_date', '>=', options.minDate);
    }

    if (options?.maxDate) {
      query = query.where('response_date', '<=', options.maxDate);
    }

    const limit = options?.limit || 50;
    const offset = options?.offset || 0;

    const outcomes = await query
      .orderBy('response_date', 'desc')
      .limit(limit)
      .offset(offset);

    return outcomes.map((o) => this.formatRecord(o));
  }

  async recordAppeal(
    id: string,
    appealReason: string,
    appealedBy: string
  ): Promise<DenialOutcomeRecord | null> {
    const now = new Date();

    const result = await this.db('denial_outcomes')
      .where('id', id)
      .update({
        appealed: true,
        appeal_status: 'PENDING',
        appeal_reason: appealReason,
        appeal_date: now,
        appeal_count: this.db.raw('appeal_count + 1'),
        updated_at: now,
      })
      .returning('*');

    if (result.length === 0) {
      return null;
    }

    return this.formatRecord(result[0]);
  }

  async updateAppealStatus(
    id: string,
    status: 'PENDING' | 'IN_PROGRESS' | 'APPROVED' | 'DENIED' | 'RESOLVED'
  ): Promise<DenialOutcomeRecord | null> {
    const updates: any = {
      appeal_status: status,
      updated_at: new Date(),
    };

    if (status === 'RESOLVED') {
      updates.resolution_date = new Date();
    }

    const result = await this.db('denial_outcomes')
      .where('id', id)
      .update(updates)
      .returning('*');

    if (result.length === 0) {
      return null;
    }

    return this.formatRecord(result[0]);
  }

  async getDeniedClaimsStats(tenantId: string, dateRange?: { start: Date; end: Date }): Promise<{
    totalDenials: number;
    totalDeniedAmount: number;
    averageDeniedAmount: number;
    denialRate: number;
    topDenialCodes: Array<{ code: string; count: number }>;
  }> {
    let query = this.db('denial_outcomes')
      .where('tenant_id', tenantId)
      .whereIn('outcome_status', ['DENIED', 'PARTIAL_DENIAL']);

    if (dateRange) {
      query = query.where('response_date', '>=', dateRange.start)
        .where('response_date', '<=', dateRange.end);
    }

    const denials = await query;

    const topCodes = await this.db('denial_outcomes')
      .where('tenant_id', tenantId)
      .whereIn('outcome_status', ['DENIED', 'PARTIAL_DENIAL'])
      .where('denial_code', '!=', null)
      .groupBy('denial_code')
      .count('* as count')
      .select('denial_code')
      .orderBy('count', 'desc')
      .limit(10);

    const totalDeniedAmount = denials.reduce((sum, d) => sum + (d.denied_amount || 0), 0);
    const averageDeniedAmount = denials.length > 0 ? totalDeniedAmount / denials.length : 0;

    // Get total claims for rate calculation
    const allClaims = await this.db('claims')
      .where('tenant_id', tenantId);

    const denialRate = allClaims.length > 0 ? denials.length / allClaims.length : 0;

    return {
      totalDenials: denials.length,
      totalDeniedAmount,
      averageDeniedAmount,
      denialRate,
      topDenialCodes: topCodes.map((c) => ({
        code: c.denial_code,
        count: Number(c.count),
      })),
    };
  }

  private formatRecord(row: any): DenialOutcomeRecord {
    return {
      id: row.id,
      claim_id: row.claim_id,
      tenant_id: row.tenant_id,
      outcome_status: row.outcome_status,
      denial_code: row.denial_code,
      denial_reason: row.denial_reason,
      denial_details: row.denial_details ? JSON.parse(row.denial_details) : undefined,
      appealed: row.appealed,
      appeal_status: row.appeal_status,
      appeal_reason: row.appeal_reason,
      appeal_count: row.appeal_count,
      billed_amount: row.billed_amount,
      paid_amount: row.paid_amount,
      denied_amount: row.denied_amount,
      submission_date: row.submission_date,
      response_date: row.response_date,
      appeal_date: row.appeal_date,
      resolution_date: row.resolution_date,
      reported_by: row.reported_by,
      reported_at: row.reported_at,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }
}

export function getDenialOutcomeRepository(): DenialOutcomeRepository {
  return new DenialOutcomeRepository();
}
