import { getDatabase } from '@hrip/database';
import { generateId } from '@hrip/shared';
import type { Knex } from 'knex';

export interface LeakageAnalyticsRecord {
  id: string;
  tenant_id: string;
  analysis_date: Date;
  period_type: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'ANNUAL';
  total_encounters: number;
  total_leakages_detected: number;
  leakages_under_review: number;
  leakages_recovered: number;
  total_estimated_leakage: number;
  total_recovered_amount: number;
  total_pending_recovery: number;
  leakage_by_type: any;
  recovery_by_type?: any;
  leakage_by_severity: any;
  top_leak_sources?: any;
  top_procedures_not_billed?: any;
  recovery_rate_pct: number;
  avg_days_to_recovery?: number;
  analyzed_by?: string;
  created_at: Date;
  updated_at: Date;
}

export interface LeakageAnalyticsInput {
  tenant_id: string;
  analysis_date: Date;
  period_type: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'ANNUAL';
  total_encounters: number;
  total_leakages_detected: number;
  leakages_under_review: number;
  leakages_recovered: number;
  total_estimated_leakage: number;
  total_recovered_amount: number;
  total_pending_recovery: number;
  leakage_by_type: any;
  recovery_by_type?: any;
  leakage_by_severity: any;
  top_leak_sources?: any;
  top_procedures_not_billed?: any;
  recovery_rate_pct: number;
  avg_days_to_recovery?: number;
  analyzed_by?: string;
}

export class LeakageAnalyticsRepository {
  private db: Knex;

  constructor() {
    this.db = getDatabase();
  }

  async create(input: LeakageAnalyticsInput): Promise<LeakageAnalyticsRecord> {
    const id = generateId();
    const now = new Date();

    const result = await this.db('leakage_analytics')
      .insert({
        id,
        tenant_id: input.tenant_id,
        analysis_date: input.analysis_date,
        period_type: input.period_type,
        total_encounters: input.total_encounters,
        total_leakages_detected: input.total_leakages_detected,
        leakages_under_review: input.leakages_under_review,
        leakages_recovered: input.leakages_recovered,
        total_estimated_leakage: input.total_estimated_leakage,
        total_recovered_amount: input.total_recovered_amount,
        total_pending_recovery: input.total_pending_recovery,
        leakage_by_type: JSON.stringify(input.leakage_by_type),
        recovery_by_type: input.recovery_by_type ? JSON.stringify(input.recovery_by_type) : null,
        leakage_by_severity: JSON.stringify(input.leakage_by_severity),
        top_leak_sources: input.top_leak_sources ? JSON.stringify(input.top_leak_sources) : null,
        top_procedures_not_billed: input.top_procedures_not_billed
          ? JSON.stringify(input.top_procedures_not_billed)
          : null,
        recovery_rate_pct: input.recovery_rate_pct,
        avg_days_to_recovery: input.avg_days_to_recovery,
        analyzed_by: input.analyzed_by,
        created_at: now,
        updated_at: now,
      })
      .returning('*');

    return this.formatRecord(result[0]);
  }

  async findLatestByPeriod(
    tenantId: string,
    periodType: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'ANNUAL'
  ): Promise<LeakageAnalyticsRecord | null> {
    const record = await this.db('leakage_analytics')
      .where('tenant_id', tenantId)
      .where('period_type', periodType)
      .orderBy('analysis_date', 'desc')
      .first();

    if (!record) return null;
    return this.formatRecord(record);
  }

  async listByTenant(
    tenantId: string,
    options?: {
      periodType?: string;
      minDate?: Date;
      maxDate?: Date;
      limit?: number;
      offset?: number;
    }
  ): Promise<LeakageAnalyticsRecord[]> {
    let query = this.db('leakage_analytics').where('tenant_id', tenantId);

    if (options?.periodType) {
      query = query.where('period_type', options.periodType);
    }

    if (options?.minDate) {
      query = query.where('analysis_date', '>=', options.minDate);
    }

    if (options?.maxDate) {
      query = query.where('analysis_date', '<=', options.maxDate);
    }

    const limit = options?.limit || 50;
    const offset = options?.offset || 0;

    const records = await query
      .orderBy('analysis_date', 'desc')
      .limit(limit)
      .offset(offset);

    return records.map((r) => this.formatRecord(r));
  }

  async getTrendData(
    tenantId: string,
    startDate: Date,
    endDate: Date,
    periodType: 'DAILY' | 'WEEKLY' | 'MONTHLY' = 'MONTHLY'
  ): Promise<{
    periods: string[];
    estimatedLeakage: number[];
    recoveredAmount: number[];
    recoveryRate: number[];
  }> {
    const records = await this.db('leakage_analytics')
      .where('tenant_id', tenantId)
      .where('period_type', periodType)
      .where('analysis_date', '>=', startDate)
      .where('analysis_date', '<=', endDate)
      .orderBy('analysis_date', 'asc');

    return {
      periods: records.map((r) => r.analysis_date.toISOString().split('T')[0]),
      estimatedLeakage: records.map((r) => r.total_estimated_leakage),
      recoveredAmount: records.map((r) => r.total_recovered_amount),
      recoveryRate: records.map((r) => r.recovery_rate_pct),
    };
  }

  private formatRecord(row: any): LeakageAnalyticsRecord {
    return {
      id: row.id,
      tenant_id: row.tenant_id,
      analysis_date: row.analysis_date,
      period_type: row.period_type,
      total_encounters: row.total_encounters,
      total_leakages_detected: row.total_leakages_detected,
      leakages_under_review: row.leakages_under_review,
      leakages_recovered: row.leakages_recovered,
      total_estimated_leakage: row.total_estimated_leakage,
      total_recovered_amount: row.total_recovered_amount,
      total_pending_recovery: row.total_pending_recovery,
      leakage_by_type: JSON.parse(row.leakage_by_type || '{}'),
      recovery_by_type: row.recovery_by_type ? JSON.parse(row.recovery_by_type) : undefined,
      leakage_by_severity: JSON.parse(row.leakage_by_severity || '{}'),
      top_leak_sources: row.top_leak_sources ? JSON.parse(row.top_leak_sources) : undefined,
      top_procedures_not_billed: row.top_procedures_not_billed
        ? JSON.parse(row.top_procedures_not_billed)
        : undefined,
      recovery_rate_pct: row.recovery_rate_pct,
      avg_days_to_recovery: row.avg_days_to_recovery,
      analyzed_by: row.analyzed_by,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }
}

export function getLeakageAnalyticsRepository(): LeakageAnalyticsRepository {
  return new LeakageAnalyticsRepository();
}
