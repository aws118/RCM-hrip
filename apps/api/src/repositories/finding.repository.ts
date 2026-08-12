import { getDatabase } from '@hrip/database';
import { generateId } from '@hrip/shared';
import type { Knex } from 'knex';

export interface FindingRecord {
  id: string;
  claim_id: string;
  finding_type: string;
  severity: 'PASS' | 'WARNING' | 'ERROR' | 'BLOCK';
  title: string;
  description: string;
  explanation: string;
  evidence: string;
  recommended_action: string;
  related_entity?: {
    type: 'diagnosis' | 'procedure' | 'charge' | 'coverage' | 'provider' | 'patient';
    id: string;
    value?: string;
  };
  rule_id?: string;
  rule_version?: number;
  confidence_score?: number;
  source: 'deterministic' | 'ai';
  created_at: Date;
}

export interface FindingSummary {
  totalFindings: number;
  passCount: number;
  warningCount: number;
  errorCount: number;
  blockCount: number;
  canSubmit: boolean;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

export class FindingRepository {
  private db: Knex;

  constructor() {
    this.db = getDatabase();
  }

  async create(finding: Omit<FindingRecord, 'id' | 'created_at'>): Promise<FindingRecord> {
    const id = generateId();
    const now = new Date();

    const result = await this.db('claim_findings')
      .insert({
        id,
        claim_id: finding.claim_id,
        finding_type: finding.finding_type,
        severity: finding.severity,
        title: finding.title,
        description: finding.description,
        explanation: finding.explanation,
        evidence: finding.evidence,
        recommended_action: finding.recommended_action,
        related_entity: finding.related_entity ? JSON.stringify(finding.related_entity) : null,
        rule_id: finding.rule_id,
        rule_version: finding.rule_version,
        confidence_score: finding.confidence_score,
        source: finding.source,
        created_at: now,
      })
      .returning('*');

    const row = result[0];
    return {
      ...row,
      related_entity: row.related_entity ? JSON.parse(row.related_entity) : undefined,
    };
  }

  async findByClaimId(claimId: string): Promise<FindingRecord[]> {
    const findings = await this.db('claim_findings')
      .where('claim_id', claimId)
      .orderBy('severity', 'desc')
      .orderBy('created_at', 'desc');

    return findings.map((f) => ({
      ...f,
      related_entity: f.related_entity ? JSON.parse(f.related_entity) : undefined,
    }));
  }

  async findById(id: string): Promise<FindingRecord | null> {
    const finding = await this.db('claim_findings').where('id', id).first();

    if (!finding) {
      return null;
    }

    return {
      ...finding,
      related_entity: finding.related_entity ? JSON.parse(finding.related_entity) : undefined,
    };
  }

  async getBySeverity(claimId: string, severity: string): Promise<FindingRecord[]> {
    const findings = await this.db('claim_findings')
      .where('claim_id', claimId)
      .where('severity', severity)
      .orderBy('created_at', 'desc');

    return findings.map((f) => ({
      ...f,
      related_entity: f.related_entity ? JSON.parse(f.related_entity) : undefined,
    }));
  }

  async getByFindingType(claimId: string, type: string): Promise<FindingRecord[]> {
    const findings = await this.db('claim_findings')
      .where('claim_id', claimId)
      .where('finding_type', type)
      .orderBy('created_at', 'desc');

    return findings.map((f) => ({
      ...f,
      related_entity: f.related_entity ? JSON.parse(f.related_entity) : undefined,
    }));
  }

  async getSummary(claimId: string): Promise<FindingSummary> {
    const findings = await this.findByClaimId(claimId);

    const summary = {
      totalFindings: findings.length,
      passCount: 0,
      warningCount: 0,
      errorCount: 0,
      blockCount: 0,
      canSubmit: false,
      riskLevel: 'LOW' as const,
    };

    findings.forEach((f) => {
      switch (f.severity) {
        case 'PASS':
          summary.passCount++;
          break;
        case 'WARNING':
          summary.warningCount++;
          break;
        case 'ERROR':
          summary.errorCount++;
          break;
        case 'BLOCK':
          summary.blockCount++;
          break;
      }
    });

    summary.canSubmit = summary.blockCount === 0;

    // Calculate risk level
    if (summary.blockCount > 0) {
      summary.riskLevel = 'CRITICAL';
    } else if (summary.errorCount > 2 || summary.warningCount > 5) {
      summary.riskLevel = 'HIGH';
    } else if (summary.errorCount > 0 || summary.warningCount > 2) {
      summary.riskLevel = 'MEDIUM';
    }

    return summary;
  }

  async deleteByClaimId(claimId: string): Promise<number> {
    return this.db('claim_findings').where('claim_id', claimId).del();
  }

  async deleteById(id: string): Promise<number> {
    return this.db('claim_findings').where('id', id).del();
  }

  async listByClaim(
    claimId: string,
    options?: {
      severity?: string;
      findingType?: string;
    }
  ): Promise<FindingRecord[]> {
    let query = this.db('claim_findings').where('claim_id', claimId);

    if (options?.severity) {
      query = query.where('severity', options.severity);
    }

    if (options?.findingType) {
      query = query.where('finding_type', options.findingType);
    }

    const findings = await query.orderBy('severity', 'desc').orderBy('created_at', 'desc');

    return findings.map((f) => ({
      ...f,
      related_entity: f.related_entity ? JSON.parse(f.related_entity) : undefined,
    }));
  }

  async getBlockingFindings(claimId: string): Promise<FindingRecord[]> {
    const findings = await this.db('claim_findings')
      .where('claim_id', claimId)
      .where('severity', 'BLOCK')
      .orderBy('created_at', 'desc');

    return findings.map((f) => ({
      ...f,
      related_entity: f.related_entity ? JSON.parse(f.related_entity) : undefined,
    }));
  }

  async getHighRiskFindings(claimId: string): Promise<FindingRecord[]> {
    const findings = await this.db('claim_findings')
      .where('claim_id', claimId)
      .whereIn('severity', ['BLOCK', 'ERROR'])
      .orderBy('severity', 'desc')
      .orderBy('created_at', 'desc');

    return findings.map((f) => ({
      ...f,
      related_entity: f.related_entity ? JSON.parse(f.related_entity) : undefined,
    }));
  }
}

export function getFindingRepository(): FindingRepository {
  return new FindingRepository();
}
