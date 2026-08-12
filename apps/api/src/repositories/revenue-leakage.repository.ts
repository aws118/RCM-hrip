import { getDatabase } from '@hrip/database';
import { generateId } from '@hrip/shared';
import type { Knex } from 'knex';

export interface LeakageRecord {
  id: string;
  tenant_id: string;
  encounter_id?: string;
  patient_id?: string;
  leakage_type:
    | 'UNBILLED_PROCEDURE'
    | 'UNBILLED_SERVICE'
    | 'MISSING_CHARGE'
    | 'CHARGE_NOT_CLAIMED'
    | 'CLAIM_NOT_SUBMITTED'
    | 'CLAIM_NOT_PAID'
    | 'UNDERPAID_CLAIM'
    | 'DUPLICATE_BILLING';
  estimated_amount: number;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  confidence_score: number;
  clinical_code?: string;
  clinical_description?: string;
  service_date?: Date;
  explanation: string;
  evidence?: any;
  claim_id?: string;
  charge_id?: string;
  status: 'DETECTED' | 'UNDER_REVIEW' | 'APPROVED_FOR_RECOVERY' | 'RECOVERED' | 'EXCLUDED' | 'CANNOT_BILL';
  resolution_notes?: string;
  resolved_by?: string;
  resolved_at?: Date;
  recovered_amount?: number;
  recovery_date?: Date;
  recovery_method?: string;
  days_since_service?: number;
  statute_expired: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface LeakageInput {
  tenant_id: string;
  encounter_id?: string;
  patient_id?: string;
  leakage_type:
    | 'UNBILLED_PROCEDURE'
    | 'UNBILLED_SERVICE'
    | 'MISSING_CHARGE'
    | 'CHARGE_NOT_CLAIMED'
    | 'CLAIM_NOT_SUBMITTED'
    | 'CLAIM_NOT_PAID'
    | 'UNDERPAID_CLAIM'
    | 'DUPLICATE_BILLING';
  estimated_amount: number;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  confidence_score: number;
  clinical_code?: string;
  clinical_description?: string;
  service_date?: Date;
  explanation: string;
  evidence?: any;
  claim_id?: string;
  charge_id?: string;
  days_since_service?: number;
}

export class RevenueLeakageRepository {
  private db: Knex;

  constructor() {
    this.db = getDatabase();
  }

  async create(input: LeakageInput): Promise<LeakageRecord> {
    const id = generateId();
    const now = new Date();

    // Calculate statute expiration (2 years for most healthcare)
    const statuteExpired =
      input.service_date && input.days_since_service && input.days_since_service > 730;

    const result = await this.db('revenue_leakage')
      .insert({
        id,
        tenant_id: input.tenant_id,
        encounter_id: input.encounter_id,
        patient_id: input.patient_id,
        leakage_type: input.leakage_type,
        estimated_amount: input.estimated_amount,
        severity: input.severity,
        confidence_score: input.confidence_score,
        clinical_code: input.clinical_code,
        clinical_description: input.clinical_description,
        service_date: input.service_date,
        explanation: input.explanation,
        evidence: input.evidence ? JSON.stringify(input.evidence) : null,
        claim_id: input.claim_id,
        charge_id: input.charge_id,
        status: 'DETECTED',
        days_since_service: input.days_since_service,
        statute_expired: statuteExpired || false,
        created_at: now,
        updated_at: now,
      })
      .returning('*');

    return this.formatRecord(result[0]);
  }

  async findById(id: string): Promise<LeakageRecord | null> {
    const record = await this.db('revenue_leakage').where('id', id).first();
    if (!record) return null;
    return this.formatRecord(record);
  }

  async listByTenant(
    tenantId: string,
    options?: {
      leakageType?: string;
      status?: string;
      severity?: string;
      minAmount?: number;
      encounterId?: string;
      patientId?: string;
      limit?: number;
      offset?: number;
    }
  ): Promise<LeakageRecord[]> {
    let query = this.db('revenue_leakage').where('tenant_id', tenantId);

    if (options?.leakageType) {
      query = query.where('leakage_type', options.leakageType);
    }

    if (options?.status) {
      query = query.where('status', options.status);
    }

    if (options?.severity) {
      query = query.where('severity', options.severity);
    }

    if (options?.minAmount) {
      query = query.where('estimated_amount', '>=', options.minAmount);
    }

    if (options?.encounterId) {
      query = query.where('encounter_id', options.encounterId);
    }

    if (options?.patientId) {
      query = query.where('patient_id', options.patientId);
    }

    const limit = options?.limit || 50;
    const offset = options?.offset || 0;

    const records = await query
      .orderBy('estimated_amount', 'desc')
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);

    return records.map((r) => this.formatRecord(r));
  }

  async updateStatus(
    id: string,
    status: 'DETECTED' | 'UNDER_REVIEW' | 'APPROVED_FOR_RECOVERY' | 'RECOVERED' | 'EXCLUDED' | 'CANNOT_BILL',
    resolvedBy?: string,
    resolutionNotes?: string
  ): Promise<LeakageRecord | null> {
    const updateData: any = {
      status,
      updated_at: new Date(),
    };

    if (resolvedBy) {
      updateData.resolved_by = resolvedBy;
      updateData.resolved_at = new Date();
    }

    if (resolutionNotes) {
      updateData.resolution_notes = resolutionNotes;
    }

    const result = await this.db('revenue_leakage')
      .where('id', id)
      .update(updateData)
      .returning('*');

    if (result.length === 0) return null;
    return this.formatRecord(result[0]);
  }

  async recordRecovery(
    id: string,
    recoveredAmount: number,
    recoveryMethod: string,
    recoveryDate?: Date
  ): Promise<LeakageRecord | null> {
    const result = await this.db('revenue_leakage')
      .where('id', id)
      .update({
        status: 'RECOVERED',
        recovered_amount: recoveredAmount,
        recovery_method: recoveryMethod,
        recovery_date: recoveryDate || new Date(),
        updated_at: new Date(),
      })
      .returning('*');

    if (result.length === 0) return null;
    return this.formatRecord(result[0]);
  }

  async getLeakageStats(tenantId: string): Promise<{
    totalDetected: number;
    totalEstimatedAmount: number;
    totalRecovered: number;
    recoveryRate: number;
    byType: Record<string, { count: number; amount: number }>;
    bySeverity: Record<string, { count: number; amount: number }>;
    byStatus: Record<string, { count: number; amount: number }>;
    avgDaysToRecovery: number;
  }> {
    const records = await this.db('revenue_leakage').where('tenant_id', tenantId);

    const stats = {
      totalDetected: records.length,
      totalEstimatedAmount: records.reduce((sum, r) => sum + r.estimated_amount, 0),
      totalRecovered: records
        .filter((r) => r.recovered_amount)
        .reduce((sum, r) => sum + (r.recovered_amount || 0), 0),
      recoveryRate: 0,
      byType: {} as Record<string, { count: number; amount: number }>,
      bySeverity: {} as Record<string, { count: number; amount: number }>,
      byStatus: {} as Record<string, { count: number; amount: number }>,
      avgDaysToRecovery: 0,
    };

    // Calculate recovery rate
    if (stats.totalEstimatedAmount > 0) {
      stats.recoveryRate = (stats.totalRecovered / stats.totalEstimatedAmount) * 100;
    }

    // Aggregate by type
    records.forEach((r) => {
      if (!stats.byType[r.leakage_type]) {
        stats.byType[r.leakage_type] = { count: 0, amount: 0 };
      }
      stats.byType[r.leakage_type].count++;
      stats.byType[r.leakage_type].amount += r.estimated_amount;
    });

    // Aggregate by severity
    records.forEach((r) => {
      if (!stats.bySeverity[r.severity]) {
        stats.bySeverity[r.severity] = { count: 0, amount: 0 };
      }
      stats.bySeverity[r.severity].count++;
      stats.bySeverity[r.severity].amount += r.estimated_amount;
    });

    // Aggregate by status
    records.forEach((r) => {
      if (!stats.byStatus[r.status]) {
        stats.byStatus[r.status] = { count: 0, amount: 0 };
      }
      stats.byStatus[r.status].count++;
      stats.byStatus[r.status].amount += r.estimated_amount;
    });

    // Calculate average days to recovery
    const recoveredRecords = records.filter((r) => r.recovered_amount && r.recovery_date);
    if (recoveredRecords.length > 0) {
      const totalDays = recoveredRecords.reduce((sum, r) => {
        if (r.recovery_date && r.created_at) {
          const days = Math.floor(
            (new Date(r.recovery_date).getTime() - new Date(r.created_at).getTime()) /
              (1000 * 60 * 60 * 24)
          );
          return sum + days;
        }
        return sum;
      }, 0);
      stats.avgDaysToRecovery = Math.round(totalDays / recoveredRecords.length);
    }

    return stats;
  }

  async getLeakageByEncounter(encounterId: string, tenantId: string): Promise<LeakageRecord[]> {
    const records = await this.db('revenue_leakage')
      .where('encounter_id', encounterId)
      .where('tenant_id', tenantId)
      .orderBy('estimated_amount', 'desc');

    return records.map((r) => this.formatRecord(r));
  }

  async getHighPriorityLeakages(tenantId: string): Promise<LeakageRecord[]> {
    const records = await this.db('revenue_leakage')
      .where('tenant_id', tenantId)
      .whereIn('severity', ['CRITICAL', 'HIGH'])
      .where('status', 'DETECTED')
      .orderBy('estimated_amount', 'desc')
      .limit(100);

    return records.map((r) => this.formatRecord(r));
  }

  private formatRecord(row: any): LeakageRecord {
    return {
      id: row.id,
      tenant_id: row.tenant_id,
      encounter_id: row.encounter_id,
      patient_id: row.patient_id,
      leakage_type: row.leakage_type,
      estimated_amount: row.estimated_amount,
      severity: row.severity,
      confidence_score: row.confidence_score,
      clinical_code: row.clinical_code,
      clinical_description: row.clinical_description,
      service_date: row.service_date,
      explanation: row.explanation,
      evidence: row.evidence ? JSON.parse(row.evidence) : undefined,
      claim_id: row.claim_id,
      charge_id: row.charge_id,
      status: row.status,
      resolution_notes: row.resolution_notes,
      resolved_by: row.resolved_by,
      resolved_at: row.resolved_at,
      recovered_amount: row.recovered_amount,
      recovery_date: row.recovery_date,
      recovery_method: row.recovery_method,
      days_since_service: row.days_since_service,
      statute_expired: row.statute_expired,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }
}

export function getRevenueLeakageRepository(): RevenueLeakageRepository {
  return new RevenueLeakageRepository();
}
