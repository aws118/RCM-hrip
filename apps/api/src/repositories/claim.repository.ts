import { getDatabase } from '@hrip/database';
import { generateId } from '@hrip/shared';
import type { Knex } from 'knex';

export interface ClaimRecord {
  id: string;
  tenant_id: string;
  claim_id: string;
  patient_id: string;
  encounter_id: string;
  payer_id: string;
  provider_npi: string;
  bill_type: string;
  frequency_code: string;
  admission_date: Date;
  discharge_date?: Date;
  validation_status: 'pending' | 'passed' | 'failed';
  workflow_status: string;
  assigned_to?: string;
  source_system: string;
  external_id?: string;
  created_by: string;
  updated_by: string;
  created_at: Date;
  updated_at: Date;
}

export interface DiagnosisRecord {
  id: string;
  claim_id: string;
  code: string;
  code_system: string;
  description: string;
  diagnosis_type: string;
  sequence_number?: number;
  present_on_admission?: string;
  onset_date?: Date;
  resolved_date?: Date;
}

export interface ProcedureRecord {
  id: string;
  claim_id: string;
  code: string;
  code_system: string;
  description: string;
  service_date: Date;
  provider_npi: string;
  units: number;
  modifiers?: string[];
  laterality?: string;
  related_diagnoses?: string[];
}

export interface ChargeRecord {
  id: string;
  claim_id: string;
  procedure_id?: string;
  charge_code: string;
  description: string;
  amount: number;
  units: number;
  rate: number;
  service_date: Date;
  sequence_number?: number;
}

export interface ClaimWithRelationships extends ClaimRecord {
  patient?: any;
  encounter?: any;
  diagnoses?: DiagnosisRecord[];
  procedures?: ProcedureRecord[];
  charges?: ChargeRecord[];
}

export class ClaimRepository {
  private db: Knex;

  constructor() {
    this.db = getDatabase();
  }

  async create(
    tenantId: string,
    claimId: string,
    data: Omit<ClaimRecord, 'id' | 'created_at' | 'updated_at'>
  ): Promise<ClaimRecord> {
    const id = generateId();
    const now = new Date();

    const result = await this.db('claims')
      .insert({
        id,
        tenant_id: tenantId,
        claim_id: claimId,
        patient_id: data.patient_id,
        encounter_id: data.encounter_id,
        payer_id: data.payer_id,
        provider_npi: data.provider_npi,
        bill_type: data.bill_type,
        frequency_code: data.frequency_code,
        admission_date: data.admission_date,
        discharge_date: data.discharge_date,
        validation_status: 'pending',
        workflow_status: 'DRAFT',
        source_system: data.source_system,
        external_id: data.external_id,
        created_by: data.created_by,
        updated_by: data.updated_by,
        created_at: now,
        updated_at: now,
      })
      .returning('*');

    return result[0];
  }

  async findById(id: string, tenantId: string): Promise<ClaimWithRelationships | null> {
    const claim = await this.db('claims')
      .where('id', id)
      .where('tenant_id', tenantId)
      .first();

    if (!claim) {
      return null;
    }

    // Load relationships
    const diagnoses = await this.db('diagnoses').where('claim_id', id);
    const procedures = await this.db('procedures').where('claim_id', id);
    const charges = await this.db('charges').where('claim_id', id);

    return {
      ...claim,
      diagnoses,
      procedures,
      charges,
    };
  }

  async listByTenant(
    tenantId: string,
    options?: {
      limit?: number;
      offset?: number;
      status?: string;
      payer_id?: string;
      assigned_to?: string;
      workflow_status?: string;
    }
  ): Promise<{ claims: ClaimRecord[]; total: number }> {
    const limit = options?.limit || 50;
    const offset = options?.offset || 0;

    let query = this.db('claims').where('tenant_id', tenantId);

    if (options?.status) {
      query = query.where('validation_status', options.status);
    }

    if (options?.payer_id) {
      query = query.where('payer_id', options.payer_id);
    }

    if (options?.assigned_to) {
      query = query.where('assigned_to', options.assigned_to);
    }

    if (options?.workflow_status) {
      query = query.where('workflow_status', options.workflow_status);
    }

    const total = await query.clone().count('* as count').first();
    const claims = await query.limit(limit).offset(offset).orderBy('created_at', 'desc');

    return {
      claims,
      total: (total as any).count || 0,
    };
  }

  async update(
    id: string,
    tenantId: string,
    updates: Partial<Omit<ClaimRecord, 'id' | 'tenant_id' | 'created_at' | 'updated_at'>>
  ): Promise<ClaimRecord | null> {
    const now = new Date();

    const result = await this.db('claims')
      .where('id', id)
      .where('tenant_id', tenantId)
      .update(
        {
          ...updates,
          updated_at: now,
        },
        '*'
      );

    if (result.length === 0) {
      return null;
    }

    return result[0];
  }

  async addDiagnosis(diagnosis: Omit<DiagnosisRecord, 'id'>): Promise<DiagnosisRecord> {
    const id = generateId();

    const result = await this.db('diagnoses')
      .insert({
        id,
        ...diagnosis,
      })
      .returning('*');

    return result[0];
  }

  async addProcedure(procedure: Omit<ProcedureRecord, 'id'>): Promise<ProcedureRecord> {
    const id = generateId();

    const result = await this.db('procedures')
      .insert({
        id,
        ...procedure,
      })
      .returning('*');

    return result[0];
  }

  async addCharge(charge: Omit<ChargeRecord, 'id'>): Promise<ChargeRecord> {
    const id = generateId();

    const result = await this.db('charges')
      .insert({
        id,
        ...charge,
      })
      .returning('*');

    return result[0];
  }

  async getDiagnoses(claimId: string): Promise<DiagnosisRecord[]> {
    return this.db('diagnoses').where('claim_id', claimId).orderBy('sequence_number');
  }

  async getProcedures(claimId: string): Promise<ProcedureRecord[]> {
    return this.db('procedures').where('claim_id', claimId).orderBy('service_date');
  }

  async getCharges(claimId: string): Promise<ChargeRecord[]> {
    return this.db('charges').where('claim_id', claimId).orderBy('sequence_number');
  }

  async getClaimsByPatient(patientId: string, tenantId: string): Promise<ClaimRecord[]> {
    return this.db('claims')
      .where('patient_id', patientId)
      .where('tenant_id', tenantId)
      .orderBy('created_at', 'desc');
  }

  async getClaimsByEncounter(encounterId: string, tenantId: string): Promise<ClaimRecord[]> {
    return this.db('claims')
      .where('encounter_id', encounterId)
      .where('tenant_id', tenantId);
  }

  async updateValidationStatus(
    id: string,
    tenantId: string,
    status: 'pending' | 'passed' | 'failed'
  ): Promise<void> {
    await this.db('claims')
      .where('id', id)
      .where('tenant_id', tenantId)
      .update({
        validation_status: status,
        updated_at: new Date(),
      });
  }

  async updateWorkflowStatus(
    id: string,
    tenantId: string,
    status: string
  ): Promise<void> {
    await this.db('claims')
      .where('id', id)
      .where('tenant_id', tenantId)
      .update({
        workflow_status: status,
        updated_at: new Date(),
      });
  }

  async assignClaim(id: string, tenantId: string, userId: string): Promise<void> {
    await this.db('claims')
      .where('id', id)
      .where('tenant_id', tenantId)
      .update({
        assigned_to: userId,
        updated_at: new Date(),
      });
  }

  async unassignClaim(id: string, tenantId: string): Promise<void> {
    await this.db('claims')
      .where('id', id)
      .where('tenant_id', tenantId)
      .update({
        assigned_to: null,
        updated_at: new Date(),
      });
  }

  async updateDenialPrediction(
    id: string,
    updates: {
      estimated_denial_probability: number;
      estimated_denial_risk: string;
      denial_risk_factors?: string;
      last_denial_prediction_at: Date;
    }
  ): Promise<void> {
    await this.db('claims')
      .where('id', id)
      .update({
        estimated_denial_probability: updates.estimated_denial_probability,
        estimated_denial_risk: updates.estimated_denial_risk,
        denial_risk_factors: updates.denial_risk_factors,
        last_denial_prediction_at: updates.last_denial_prediction_at,
        updated_at: new Date(),
      });
  }

  async updateDenialStatus(
    id: string,
    status: 'NOT_SUBMITTED' | 'SUBMITTED' | 'PAID' | 'DENIED' | 'APPEALED' | 'RESOLVED'
  ): Promise<void> {
    await this.db('claims')
      .where('id', id)
      .update({
        denial_status: status,
        updated_at: new Date(),
      });
  }

  async listByTenantSimple(tenantId: string, limit?: number): Promise<ClaimRecord[]> {
    return this.db('claims')
      .where('tenant_id', tenantId)
      .orderBy('created_at', 'desc')
      .limit(limit || 50);
  }
}

export function getClaimRepository(): ClaimRepository {
  return new ClaimRepository();
}
