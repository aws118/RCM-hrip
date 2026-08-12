import { NotFoundError, ValidationError } from '@hrip/shared';
import { getClaimRepository } from '../repositories/claim.repository.js';
import { getClaimNoteRepository } from '../repositories/claim-note.repository.js';
import { logAuditEvent } from './auth.service.js';

export interface CreateClaimRequest {
  claimId: string;
  patientId: string;
  encounterId: string;
  payerId: string;
  providerNPI: string;
  billType: string;
  frequencyCode: string;
  admissionDate: string;
  dischargeDate?: string;
  sourceSystem: 'trakcare' | 'hl7' | 'fhir' | 'csv' | 'json' | 'manual';
  externalId?: string;
}

export interface DiagnosisInput {
  code: string;
  codeSystem: string;
  description: string;
  diagnosisType: 'primary' | 'secondary' | 'external' | 'comorbidity';
  sequenceNumber?: number;
  presentOnAdmission?: string;
  onsetDate?: string;
  resolvedDate?: string;
}

export interface ProcedureInput {
  code: string;
  codeSystem: string;
  description: string;
  serviceDate: string;
  providerNPI: string;
  units?: number;
  modifiers?: string[];
  laterality?: string;
  relatedDiagnoses?: string[];
}

export interface ChargeInput {
  procedureId?: string;
  chargeCode: string;
  description: string;
  amount: number; // in cents
  units: number;
  rate: number; // in cents
  serviceDate: string;
  sequenceNumber?: number;
}

export interface UpdateClaimRequest {
  payerId?: string;
  providerNPI?: string;
  billType?: string;
  frequencyCode?: string;
  admissionDate?: string;
  dischargeDate?: string;
}

export interface ClaimResponse {
  id: string;
  claimId: string;
  patientId: string;
  encounterId: string;
  payerId: string;
  providerNPI: string;
  billType: string;
  frequencyCode: string;
  admissionDate: string;
  dischargeDate?: string;
  validationStatus: 'pending' | 'passed' | 'failed';
  workflowStatus: string;
  assignedTo?: string;
  sourceSystem: string;
  externalId?: string;
  diagnoses: any[];
  procedures: any[];
  charges: any[];
  createdAt: string;
  updatedAt: string;
}

export interface ClaimNoteResponse {
  id: string;
  claimId: string;
  authorId: string;
  text: string;
  noteType: 'internal' | 'correction' | 'review';
  createdAt: string;
}

export async function createClaim(
  tenantId: string,
  request: CreateClaimRequest,
  createdBy: string
): Promise<ClaimResponse> {
  const claimRepo = getClaimRepository();

  // Validate required fields
  if (!request.claimId || !request.patientId || !request.encounterId) {
    throw new ValidationError('Missing required fields: claimId, patientId, encounterId');
  }

  // Parse dates
  const admissionDate = new Date(request.admissionDate);
  if (isNaN(admissionDate.getTime())) {
    throw new ValidationError('Invalid admission date format');
  }

  // Create claim
  const claim = await claimRepo.create(tenantId, request.claimId, {
    patient_id: request.patientId,
    encounter_id: request.encounterId,
    payer_id: request.payerId,
    provider_npi: request.providerNPI,
    bill_type: request.billType,
    frequency_code: request.frequencyCode,
    admission_date: admissionDate,
    discharge_date: request.dischargeDate ? new Date(request.dischargeDate) : undefined,
    source_system: request.sourceSystem,
    external_id: request.externalId,
    created_by: createdBy,
    updated_by: createdBy,
  });

  // Log audit event
  await logAuditEvent({
    tenantId,
    userId: createdBy,
    action: 'claim_created',
    entityType: 'claim',
    entityId: claim.id,
    after: {
      claimId: claim.claim_id,
      patientId: claim.patient_id,
      payer: claim.payer_id,
    },
  });

  const claimWithRels = await claimRepo.findById(claim.id, tenantId);
  return formatClaimResponse(claimWithRels!);
}

export async function getClaimById(id: string, tenantId: string): Promise<ClaimResponse> {
  const claimRepo = getClaimRepository();
  const claim = await claimRepo.findById(id, tenantId);

  if (!claim) {
    throw new NotFoundError('Claim', id);
  }

  return formatClaimResponse(claim);
}

export async function listClaims(
  tenantId: string,
  options?: {
    limit?: number;
    offset?: number;
    status?: string;
    payer_id?: string;
    assigned_to?: string;
    workflow_status?: string;
  }
): Promise<{ claims: ClaimResponse[]; total: number }> {
  const claimRepo = getClaimRepository();
  const result = await claimRepo.listByTenant(tenantId, options);

  return {
    claims: result.claims.map((c) => ({
      id: c.id,
      claimId: c.claim_id,
      patientId: c.patient_id,
      encounterId: c.encounter_id,
      payerId: c.payer_id,
      providerNPI: c.provider_npi,
      billType: c.bill_type,
      frequencyCode: c.frequency_code,
      admissionDate: new Date(c.admission_date).toISOString(),
      dischargeDate: c.discharge_date ? new Date(c.discharge_date).toISOString() : undefined,
      validationStatus: c.validation_status,
      workflowStatus: c.workflow_status,
      assignedTo: c.assigned_to,
      sourceSystem: c.source_system,
      externalId: c.external_id,
      createdAt: new Date(c.created_at).toISOString(),
      updatedAt: new Date(c.updated_at).toISOString(),
    } as any)),
    total: result.total,
  };
}

export async function updateClaim(
  id: string,
  tenantId: string,
  request: UpdateClaimRequest,
  updatedBy: string
): Promise<ClaimResponse> {
  const claimRepo = getClaimRepository();

  // Get current claim
  const currentClaim = await claimRepo.findById(id, tenantId);
  if (!currentClaim) {
    throw new NotFoundError('Claim', id);
  }

  // Validate dates if provided
  const updates: any = {};
  if (request.admissionDate) {
    const date = new Date(request.admissionDate);
    if (isNaN(date.getTime())) {
      throw new ValidationError('Invalid admission date format');
    }
    updates.admission_date = date;
  }

  if (request.dischargeDate) {
    const date = new Date(request.dischargeDate);
    if (isNaN(date.getTime())) {
      throw new ValidationError('Invalid discharge date format');
    }
    updates.discharge_date = date;
  }

  if (request.payerId) updates.payer_id = request.payerId;
  if (request.providerNPI) updates.provider_npi = request.providerNPI;
  if (request.billType) updates.bill_type = request.billType;
  if (request.frequencyCode) updates.frequency_code = request.frequencyCode;

  updates.updated_by = updatedBy;

  const updated = await claimRepo.update(id, tenantId, updates);

  if (!updated) {
    throw new NotFoundError('Claim', id);
  }

  // Log audit event
  await logAuditEvent({
    tenantId,
    userId: updatedBy,
    action: 'claim_updated',
    entityType: 'claim',
    entityId: id,
    before: {
      payerId: currentClaim.payer_id,
      providerNPI: currentClaim.provider_npi,
    },
    after: {
      payerId: request.payerId || currentClaim.payer_id,
      providerNPI: request.providerNPI || currentClaim.provider_npi,
    },
  });

  const claimWithRels = await claimRepo.findById(id, tenantId);
  return formatClaimResponse(claimWithRels!);
}

export async function addDiagnosis(
  claimId: string,
  tenantId: string,
  diagnosis: DiagnosisInput,
  addedBy: string
): Promise<any> {
  const claimRepo = getClaimRepository();

  // Verify claim exists
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  // Add diagnosis
  const result = await claimRepo.addDiagnosis({
    claim_id: claimId,
    code: diagnosis.code,
    code_system: diagnosis.codeSystem,
    description: diagnosis.description,
    diagnosis_type: diagnosis.diagnosisType,
    sequence_number: diagnosis.sequenceNumber,
    present_on_admission: diagnosis.presentOnAdmission,
    onset_date: diagnosis.onsetDate ? new Date(diagnosis.onsetDate) : undefined,
    resolved_date: diagnosis.resolvedDate ? new Date(diagnosis.resolvedDate) : undefined,
  });

  // Log audit event
  await logAuditEvent({
    tenantId,
    userId: addedBy,
    action: 'diagnosis_added',
    entityType: 'diagnosis',
    entityId: result.id,
    after: {
      code: diagnosis.code,
      claimId,
    },
  });

  return formatDiagnosisResponse(result);
}

export async function addProcedure(
  claimId: string,
  tenantId: string,
  procedure: ProcedureInput,
  addedBy: string
): Promise<any> {
  const claimRepo = getClaimRepository();

  // Verify claim exists
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  // Add procedure
  const result = await claimRepo.addProcedure({
    claim_id: claimId,
    code: procedure.code,
    code_system: procedure.codeSystem,
    description: procedure.description,
    service_date: new Date(procedure.serviceDate),
    provider_npi: procedure.providerNPI,
    units: procedure.units || 1,
    modifiers: procedure.modifiers,
    laterality: procedure.laterality,
    related_diagnoses: procedure.relatedDiagnoses,
  });

  // Log audit event
  await logAuditEvent({
    tenantId,
    userId: addedBy,
    action: 'procedure_added',
    entityType: 'procedure',
    entityId: result.id,
    after: {
      code: procedure.code,
      claimId,
    },
  });

  return formatProcedureResponse(result);
}

export async function addCharge(
  claimId: string,
  tenantId: string,
  charge: ChargeInput,
  addedBy: string
): Promise<any> {
  const claimRepo = getClaimRepository();

  // Verify claim exists
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  // Validate amount
  if (charge.amount <= 0) {
    throw new ValidationError('Charge amount must be greater than 0');
  }

  // Add charge
  const result = await claimRepo.addCharge({
    claim_id: claimId,
    procedure_id: charge.procedureId,
    charge_code: charge.chargeCode,
    description: charge.description,
    amount: charge.amount,
    units: charge.units,
    rate: charge.rate,
    service_date: new Date(charge.serviceDate),
    sequence_number: charge.sequenceNumber,
  });

  // Log audit event
  await logAuditEvent({
    tenantId,
    userId: addedBy,
    action: 'charge_added',
    entityType: 'charge',
    entityId: result.id,
    after: {
      code: charge.chargeCode,
      amount: charge.amount,
      claimId,
    },
  });

  return formatChargeResponse(result);
}

export async function addClaimNote(
  claimId: string,
  tenantId: string,
  text: string,
  noteType: 'internal' | 'correction' | 'review',
  authorId: string
): Promise<ClaimNoteResponse> {
  const claimRepo = getClaimRepository();
  const noteRepo = getClaimNoteRepository();

  // Verify claim exists
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  // Validate note text
  if (!text || text.trim().length === 0) {
    throw new ValidationError('Note text cannot be empty');
  }

  // Add note
  const note = await noteRepo.create(claimId, authorId, text, noteType);

  // Log audit event
  await logAuditEvent({
    tenantId,
    userId: authorId,
    action: 'claim_note_added',
    entityType: 'claim_note',
    entityId: note.id,
    after: {
      noteType,
      claimId,
    },
  });

  return formatNoteResponse(note);
}

export async function getClaimNotes(claimId: string, tenantId: string): Promise<ClaimNoteResponse[]> {
  const claimRepo = getClaimRepository();
  const noteRepo = getClaimNoteRepository();

  // Verify claim exists
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  const notes = await noteRepo.getByClaimId(claimId);
  return notes.map(formatNoteResponse);
}

export async function assignClaim(
  claimId: string,
  tenantId: string,
  userId: string,
  assignedBy: string
): Promise<void> {
  const claimRepo = getClaimRepository();

  // Verify claim exists
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  await claimRepo.assignClaim(claimId, tenantId, userId);

  // Log audit event
  await logAuditEvent({
    tenantId,
    userId: assignedBy,
    action: 'claim_assigned',
    entityType: 'claim',
    entityId: claimId,
    after: {
      assignedTo: userId,
    },
  });
}

function formatClaimResponse(claim: any): ClaimResponse {
  return {
    id: claim.id,
    claimId: claim.claim_id,
    patientId: claim.patient_id,
    encounterId: claim.encounter_id,
    payerId: claim.payer_id,
    providerNPI: claim.provider_npi,
    billType: claim.bill_type,
    frequencyCode: claim.frequency_code,
    admissionDate: new Date(claim.admission_date).toISOString(),
    dischargeDate: claim.discharge_date ? new Date(claim.discharge_date).toISOString() : undefined,
    validationStatus: claim.validation_status,
    workflowStatus: claim.workflow_status,
    assignedTo: claim.assigned_to,
    sourceSystem: claim.source_system,
    externalId: claim.external_id,
    diagnoses: (claim.diagnoses || []).map(formatDiagnosisResponse),
    procedures: (claim.procedures || []).map(formatProcedureResponse),
    charges: (claim.charges || []).map(formatChargeResponse),
    createdAt: new Date(claim.created_at).toISOString(),
    updatedAt: new Date(claim.updated_at).toISOString(),
  };
}

function formatDiagnosisResponse(diagnosis: any): any {
  return {
    id: diagnosis.id,
    code: diagnosis.code,
    codeSystem: diagnosis.code_system,
    description: diagnosis.description,
    diagnosisType: diagnosis.diagnosis_type,
    sequenceNumber: diagnosis.sequence_number,
    presentOnAdmission: diagnosis.present_on_admission,
    onsetDate: diagnosis.onset_date ? new Date(diagnosis.onset_date).toISOString() : undefined,
    resolvedDate: diagnosis.resolved_date ? new Date(diagnosis.resolved_date).toISOString() : undefined,
  };
}

function formatProcedureResponse(procedure: any): any {
  return {
    id: procedure.id,
    code: procedure.code,
    codeSystem: procedure.code_system,
    description: procedure.description,
    serviceDate: new Date(procedure.service_date).toISOString(),
    providerNPI: procedure.provider_npi,
    units: procedure.units,
    modifiers: procedure.modifiers,
    laterality: procedure.laterality,
    relatedDiagnoses: procedure.related_diagnoses,
  };
}

function formatChargeResponse(charge: any): any {
  return {
    id: charge.id,
    procedureId: charge.procedure_id,
    chargeCode: charge.charge_code,
    description: charge.description,
    amount: charge.amount,
    units: charge.units,
    rate: charge.rate,
    serviceDate: new Date(charge.service_date).toISOString(),
    sequenceNumber: charge.sequence_number,
  };
}

function formatNoteResponse(note: any): ClaimNoteResponse {
  return {
    id: note.id,
    claimId: note.claim_id,
    authorId: note.author_id,
    text: note.text,
    noteType: note.note_type,
    createdAt: new Date(note.created_at).toISOString(),
  };
}
