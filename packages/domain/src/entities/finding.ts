export type FindingType =
  | 'CODING'
  | 'DEMOGRAPHIC'
  | 'COVERAGE'
  | 'AUTHORIZATION'
  | 'DUPLICATION'
  | 'BUNDLING'
  | 'MEDICAL_NECESSITY'
  | 'DOCUMENTATION'
  | 'PROVIDER'
  | 'PAYER'
  | 'CLAIM'
  | 'ENCOUNTER'
  | 'CHARGE'
  | 'MODIFIER'
  | 'UNITS'
  | 'DATE'
  | 'CONTRACT';

export type FindingSeverity = 'PASS' | 'WARNING' | 'ERROR' | 'BLOCK';

export interface ClaimFinding {
  id: string;
  claimId: string;
  findingType: FindingType;
  severity: FindingSeverity;
  title: string;
  description: string;
  explanation: string;
  evidence: string;
  recommendedAction: string;
  relatedEntity?: {
    type: 'diagnosis' | 'procedure' | 'charge' | 'coverage' | 'provider' | 'patient';
    id: string;
    value?: string;
  };
  ruleId?: string;
  ruleVersion?: string;
  confidenceScore?: number; // 0-1 for AI-generated
  source: 'deterministic' | 'ai';
  createdAt: Date;
}

export interface ValidationSummary {
  totalFindings: number;
  passCount: number;
  warningCount: number;
  errorCount: number;
  blockCount: number;
  canSubmit: boolean;
  estimatedDenialRisk?: number;
  lastValidatedAt: Date;
}

export interface CreateFindingInput {
  claimId: string;
  findingType: FindingType;
  severity: FindingSeverity;
  title: string;
  description: string;
  explanation: string;
  evidence: string;
  recommendedAction: string;
  relatedEntity?: {
    type: 'diagnosis' | 'procedure' | 'charge' | 'coverage' | 'provider' | 'patient';
    id: string;
    value?: string;
  };
  ruleId?: string;
  ruleVersion?: string;
  confidenceScore?: number;
  source: 'deterministic' | 'ai';
}
