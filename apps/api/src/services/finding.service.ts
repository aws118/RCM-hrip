import { NotFoundError, ValidationError } from '@hrip/shared';
import { getFindingRepository } from '../repositories/finding.repository.js';
import { getClaimRepository } from '../repositories/claim.repository.js';
import { logAuditEvent } from './auth.service.js';

export interface CreateFindingRequest {
  findingType: string;
  severity: 'PASS' | 'WARNING' | 'ERROR' | 'BLOCK';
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
  ruleVersion?: number;
  confidenceScore?: number;
  source: 'deterministic' | 'ai';
}

export interface FindingResponse {
  id: string;
  claimId: string;
  findingType: string;
  severity: 'PASS' | 'WARNING' | 'ERROR' | 'BLOCK';
  title: string;
  description: string;
  explanation: string;
  evidence: string;
  recommendedAction: string;
  relatedEntity?: any;
  ruleId?: string;
  ruleVersion?: number;
  confidenceScore?: number;
  source: 'deterministic' | 'ai';
  createdAt: string;
}

export interface ValidationSummaryResponse {
  claimId: string;
  totalFindings: number;
  passCount: number;
  warningCount: number;
  errorCount: number;
  blockCount: number;
  canSubmit: boolean;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  blockingFindings: FindingResponse[];
}

export async function createFinding(
  claimId: string,
  tenantId: string,
  request: CreateFindingRequest,
  createdBy: string
): Promise<FindingResponse> {
  const claimRepo = getClaimRepository();
  const findingRepo = getFindingRepository();

  // Verify claim exists in tenant
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  // Validate required fields
  if (!request.title || !request.description || !request.explanation) {
    throw new ValidationError('Missing required fields: title, description, explanation');
  }

  // Validate severity
  const validSeverities = ['PASS', 'WARNING', 'ERROR', 'BLOCK'];
  if (!validSeverities.includes(request.severity)) {
    throw new ValidationError(`Invalid severity: ${request.severity}`);
  }

  // Create finding
  const finding = await findingRepo.create({
    claim_id: claimId,
    finding_type: request.findingType,
    severity: request.severity,
    title: request.title,
    description: request.description,
    explanation: request.explanation,
    evidence: request.evidence,
    recommended_action: request.recommendedAction,
    related_entity: request.relatedEntity,
    rule_id: request.ruleId,
    rule_version: request.ruleVersion,
    confidence_score: request.confidenceScore,
    source: request.source,
  });

  // Log audit event
  await logAuditEvent({
    tenantId,
    userId: createdBy,
    action: 'finding_created',
    entityType: 'claim_finding',
    entityId: finding.id,
    after: {
      claimId,
      severity: request.severity,
      findingType: request.findingType,
    },
  });

  return formatFindingResponse(finding);
}

export async function getFindingById(
  id: string,
  claimId: string,
  tenantId: string
): Promise<FindingResponse> {
  const claimRepo = getClaimRepository();
  const findingRepo = getFindingRepository();

  // Verify claim exists in tenant
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  // Get finding
  const finding = await findingRepo.findById(id);
  if (!finding || finding.claim_id !== claimId) {
    throw new NotFoundError('Finding', id);
  }

  return formatFindingResponse(finding);
}

export async function getFindingsByClaimId(
  claimId: string,
  tenantId: string,
  options?: {
    severity?: string;
    findingType?: string;
  }
): Promise<FindingResponse[]> {
  const claimRepo = getClaimRepository();
  const findingRepo = getFindingRepository();

  // Verify claim exists in tenant
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  // Get findings
  const findings = await findingRepo.listByClaim(claimId, options);
  return findings.map(formatFindingResponse);
}

export async function getValidationSummary(
  claimId: string,
  tenantId: string
): Promise<ValidationSummaryResponse> {
  const claimRepo = getClaimRepository();
  const findingRepo = getFindingRepository();

  // Verify claim exists in tenant
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  // Get summary
  const summary = await findingRepo.getSummary(claimId);

  // Get blocking findings
  const blockingFindings = await findingRepo.getBlockingFindings(claimId);

  return {
    claimId,
    totalFindings: summary.totalFindings,
    passCount: summary.passCount,
    warningCount: summary.warningCount,
    errorCount: summary.errorCount,
    blockCount: summary.blockCount,
    canSubmit: summary.canSubmit,
    riskLevel: summary.riskLevel,
    blockingFindings: blockingFindings.map(formatFindingResponse),
  };
}

export async function getFindingsBySeverity(
  claimId: string,
  tenantId: string,
  severity: string
): Promise<FindingResponse[]> {
  const claimRepo = getClaimRepository();
  const findingRepo = getFindingRepository();

  // Verify claim exists in tenant
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  // Validate severity
  const validSeverities = ['PASS', 'WARNING', 'ERROR', 'BLOCK'];
  if (!validSeverities.includes(severity)) {
    throw new ValidationError(`Invalid severity: ${severity}`);
  }

  const findings = await findingRepo.getBySeverity(claimId, severity);
  return findings.map(formatFindingResponse);
}

export async function getFindingsByType(
  claimId: string,
  tenantId: string,
  type: string
): Promise<FindingResponse[]> {
  const claimRepo = getClaimRepository();
  const findingRepo = getFindingRepository();

  // Verify claim exists in tenant
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  const findings = await findingRepo.getByFindingType(claimId, type);
  return findings.map(formatFindingResponse);
}

export async function bulkCreateFindings(
  claimId: string,
  tenantId: string,
  requests: CreateFindingRequest[],
  createdBy: string
): Promise<FindingResponse[]> {
  const claimRepo = getClaimRepository();
  const findingRepo = getFindingRepository();

  // Verify claim exists in tenant
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  // Create all findings
  const findings: FindingResponse[] = [];

  for (const request of requests) {
    const finding = await findingRepo.create({
      claim_id: claimId,
      finding_type: request.findingType,
      severity: request.severity,
      title: request.title,
      description: request.description,
      explanation: request.explanation,
      evidence: request.evidence,
      recommended_action: request.recommendedAction,
      related_entity: request.relatedEntity,
      rule_id: request.ruleId,
      rule_version: request.ruleVersion,
      confidence_score: request.confidenceScore,
      source: request.source,
    });

    findings.push(formatFindingResponse(finding));
  }

  // Log audit event for bulk creation
  await logAuditEvent({
    tenantId,
    userId: createdBy,
    action: 'findings_bulk_created',
    entityType: 'claim',
    entityId: claimId,
    after: {
      count: findings.length,
      blockCount: findings.filter((f) => f.severity === 'BLOCK').length,
      errorCount: findings.filter((f) => f.severity === 'ERROR').length,
    },
  });

  return findings;
}

export async function deleteAllFindingsForClaim(
  claimId: string,
  tenantId: string,
  deletedBy: string
): Promise<number> {
  const claimRepo = getClaimRepository();
  const findingRepo = getFindingRepository();

  // Verify claim exists in tenant
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  // Get current findings before deletion
  const findings = await findingRepo.findByClaimId(claimId);

  // Delete findings
  const deletedCount = await findingRepo.deleteByClaimId(claimId);

  // Log audit event
  await logAuditEvent({
    tenantId,
    userId: deletedBy,
    action: 'findings_cleared',
    entityType: 'claim',
    entityId: claimId,
    before: {
      count: findings.length,
    },
  });

  return deletedCount;
}

export async function validateClaimReadiness(
  claimId: string,
  tenantId: string
): Promise<{
  isReady: boolean;
  blockingIssues: FindingResponse[];
  warnings: FindingResponse[];
  message: string;
}> {
  const findingRepo = getFindingRepository();
  const claimRepo = getClaimRepository();

  // Verify claim exists in tenant
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  // Get blocking findings
  const blockingIssues = await findingRepo.getBlockingFindings(claimId);

  // Get warnings
  const warnings = await findingRepo.getBySeverity(claimId, 'WARNING');

  const isReady = blockingIssues.length === 0;

  let message = '';
  if (isReady) {
    if (warnings.length === 0) {
      message = 'Claim is ready for submission with no issues.';
    } else {
      message = `Claim is ready for submission but has ${warnings.length} warning(s).`;
    }
  } else {
    message = `Claim has ${blockingIssues.length} blocking issue(s) that must be resolved before submission.`;
  }

  return {
    isReady,
    blockingIssues: blockingIssues.map(formatFindingResponse),
    warnings: warnings.map(formatFindingResponse),
    message,
  };
}

function formatFindingResponse(finding: any): FindingResponse {
  return {
    id: finding.id,
    claimId: finding.claim_id,
    findingType: finding.finding_type,
    severity: finding.severity,
    title: finding.title,
    description: finding.description,
    explanation: finding.explanation,
    evidence: finding.evidence,
    recommendedAction: finding.recommended_action,
    relatedEntity: finding.related_entity,
    ruleId: finding.rule_id,
    ruleVersion: finding.rule_version,
    confidenceScore: finding.confidence_score,
    source: finding.source,
    createdAt: new Date(finding.created_at).toISOString(),
  };
}
