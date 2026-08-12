export type WorkflowStatus =
  | 'DRAFT'
  | 'INGESTED'
  | 'VALIDATING'
  | 'VALIDATION_FAILED'
  | 'REVIEW_REQUIRED'
  | 'READY_FOR_SUBMISSION'
  | 'SUBMITTED'
  | 'ACCEPTED'
  | 'DENIED'
  | 'APPEAL'
  | 'PAID'
  | 'CLOSED';

export interface Claim {
  id: string;
  tenantId: string;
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
  workflowStatus: WorkflowStatus;
  assignedTo?: string;
  sourceSystem: 'trakcare' | 'hl7' | 'fhir' | 'csv' | 'json' | 'manual';
  externalId?: string;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  updatedBy: string;
}

export interface CreateClaimInput {
  tenantId: string;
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

export interface ClaimNote {
  id: string;
  claimId: string;
  authorId: string;
  text: string;
  noteType: 'internal' | 'correction' | 'review';
  createdAt: Date;
}
