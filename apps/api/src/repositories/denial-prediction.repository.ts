import { getDatabase } from '@hrip/database';
import { generateId } from '@hrip/shared';
import type { Knex } from 'knex';

export interface RiskFactor {
  name: string;
  score: number; // 0-1
  category: string;
  explanation: string;
}

export interface DenialPredictionRecord {
  id: string;
  claim_id: string;
  tenant_id: string;
  denial_probability: number;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  risk_explanation: string;
  top_risk_factors: RiskFactor[];
  contributing_findings?: string[]; // Finding IDs
  model_version: string;
  model_confidence?: number;
  model_trained_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface DenialPredictionInput {
  claim_id: string;
  tenant_id: string;
  denial_probability: number;
  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  risk_explanation: string;
  top_risk_factors: RiskFactor[];
  contributing_findings?: string[];
  model_version: string;
  model_confidence?: number;
  model_trained_at?: Date;
}

export class DenialPredictionRepository {
  private db: Knex;

  constructor() {
    this.db = getDatabase();
  }

  async create(input: DenialPredictionInput): Promise<DenialPredictionRecord> {
    const id = generateId();
    const now = new Date();

    const result = await this.db('denial_predictions')
      .insert({
        id,
        claim_id: input.claim_id,
        tenant_id: input.tenant_id,
        denial_probability: input.denial_probability,
        risk_level: input.risk_level,
        risk_explanation: input.risk_explanation,
        top_risk_factors: JSON.stringify(input.top_risk_factors),
        contributing_findings: input.contributing_findings ? JSON.stringify(input.contributing_findings) : null,
        model_version: input.model_version,
        model_confidence: input.model_confidence,
        model_trained_at: input.model_trained_at,
        created_at: now,
        updated_at: now,
      })
      .returning('*');

    const row = result[0];
    return this.formatRecord(row);
  }

  async findByClaimId(claimId: string): Promise<DenialPredictionRecord | null> {
    const prediction = await this.db('denial_predictions')
      .where('claim_id', claimId)
      .orderBy('created_at', 'desc')
      .first();

    if (!prediction) {
      return null;
    }

    return this.formatRecord(prediction);
  }

  async findById(id: string): Promise<DenialPredictionRecord | null> {
    const prediction = await this.db('denial_predictions').where('id', id).first();

    if (!prediction) {
      return null;
    }

    return this.formatRecord(prediction);
  }

  async listByTenant(
    tenantId: string,
    options?: {
      riskLevel?: string;
      minProbability?: number;
      maxProbability?: number;
      limit?: number;
      offset?: number;
    }
  ): Promise<DenialPredictionRecord[]> {
    let query = this.db('denial_predictions')
      .where('tenant_id', tenantId);

    if (options?.riskLevel) {
      query = query.where('risk_level', options.riskLevel);
    }

    if (options?.minProbability !== undefined) {
      query = query.where('denial_probability', '>=', options.minProbability);
    }

    if (options?.maxProbability !== undefined) {
      query = query.where('denial_probability', '<=', options.maxProbability);
    }

    const limit = options?.limit || 50;
    const offset = options?.offset || 0;

    const predictions = await query
      .orderBy('denial_probability', 'desc')
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);

    return predictions.map((p) => this.formatRecord(p));
  }

  async getHighRiskPredictions(tenantId: string): Promise<DenialPredictionRecord[]> {
    const predictions = await this.db('denial_predictions')
      .where('tenant_id', tenantId)
      .where('risk_level', 'CRITICAL')
      .orderBy('denial_probability', 'desc')
      .limit(100);

    return predictions.map((p) => this.formatRecord(p));
  }

  async update(
    id: string,
    updates: Partial<DenialPredictionInput>
  ): Promise<DenialPredictionRecord | null> {
    const updateData: any = { updated_at: new Date() };

    if (updates.denial_probability !== undefined) updateData.denial_probability = updates.denial_probability;
    if (updates.risk_level !== undefined) updateData.risk_level = updates.risk_level;
    if (updates.risk_explanation !== undefined) updateData.risk_explanation = updates.risk_explanation;
    if (updates.top_risk_factors !== undefined) updateData.top_risk_factors = JSON.stringify(updates.top_risk_factors);
    if (updates.contributing_findings !== undefined) updateData.contributing_findings = JSON.stringify(updates.contributing_findings);

    const result = await this.db('denial_predictions')
      .where('id', id)
      .update(updateData)
      .returning('*');

    if (result.length === 0) {
      return null;
    }

    return this.formatRecord(result[0]);
  }

  async deleteByClaimId(claimId: string): Promise<number> {
    return this.db('denial_predictions').where('claim_id', claimId).del();
  }

  async getStats(tenantId: string): Promise<{
    totalPredictions: number;
    highRiskCount: number;
    averageDenialProbability: number;
    riskDistribution: Record<string, number>;
  }> {
    const predictions = await this.db('denial_predictions')
      .where('tenant_id', tenantId)
      .select('risk_level', 'denial_probability');

    const stats = {
      totalPredictions: predictions.length,
      highRiskCount: predictions.filter((p) => ['HIGH', 'CRITICAL'].includes(p.risk_level)).length,
      averageDenialProbability: predictions.length > 0
        ? predictions.reduce((sum, p) => sum + p.denial_probability, 0) / predictions.length
        : 0,
      riskDistribution: {
        LOW: predictions.filter((p) => p.risk_level === 'LOW').length,
        MEDIUM: predictions.filter((p) => p.risk_level === 'MEDIUM').length,
        HIGH: predictions.filter((p) => p.risk_level === 'HIGH').length,
        CRITICAL: predictions.filter((p) => p.risk_level === 'CRITICAL').length,
      },
    };

    return stats;
  }

  private formatRecord(row: any): DenialPredictionRecord {
    return {
      id: row.id,
      claim_id: row.claim_id,
      tenant_id: row.tenant_id,
      denial_probability: row.denial_probability,
      risk_level: row.risk_level,
      risk_explanation: row.risk_explanation,
      top_risk_factors: JSON.parse(row.top_risk_factors || '[]'),
      contributing_findings: row.contributing_findings ? JSON.parse(row.contributing_findings) : undefined,
      model_version: row.model_version,
      model_confidence: row.model_confidence,
      model_trained_at: row.model_trained_at,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
  }
}

export function getDenialPredictionRepository(): DenialPredictionRepository {
  return new DenialPredictionRepository();
}
