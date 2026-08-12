import { NotFoundError, ValidationError } from '@hrip/shared';
import { getDenialPredictionRepository, type RiskFactor } from '../repositories/denial-prediction.repository.js';
import { getDenialOutcomeRepository } from '../repositories/denial-outcome.repository.js';
import { getClaimRepository } from '../repositories/claim.repository.js';
import { getFindingRepository } from '../repositories/finding.repository.js';
import { logAuditEvent } from './auth.service.js';

export interface DenialPredictionResponse {
  id: string;
  claimId: string;
  denialProbability: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  riskExplanation: string;
  topRiskFactors: RiskFactor[];
  contributingFindings: string[];
  modelVersion: string;
  modelConfidence?: number;
  createdAt: string;
}

export interface DenialRiskAnalysis {
  claimId: string;
  denialProbability: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  riskFactors: RiskFactor[];
  riskExplanation: string;
  recommendations: string[];
}

export async function predictClaimDenial(
  claimId: string,
  tenantId: string,
  userId: string
): Promise<DenialPredictionResponse> {
  const claimRepo = getClaimRepository();
  const predictionRepo = getDenialPredictionRepository();
  const findingRepo = getFindingRepository();

  // Verify claim exists in tenant
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  // Get validation findings for the claim
  const findings = await findingRepo.findByClaimId(claimId);

  // Analyze risk factors
  const { riskFactors, denialProbability, riskLevel, riskExplanation } = analyzeRiskFactors(claim, findings);

  // Check if prediction already exists
  const existing = await predictionRepo.findByClaimId(claimId);
  if (existing) {
    await predictionRepo.update(existing.id, {
      denial_probability: denialProbability,
      risk_level: riskLevel,
      risk_explanation: riskExplanation,
      top_risk_factors: riskFactors,
      contributing_findings: findings.map((f) => f.id),
    });
  }

  // Create new prediction
  const prediction = await predictionRepo.create({
    claim_id: claimId,
    tenant_id: tenantId,
    denial_probability: denialProbability,
    risk_level: riskLevel,
    risk_explanation: riskExplanation,
    top_risk_factors: riskFactors,
    contributing_findings: findings.map((f) => f.id),
    model_version: '1.0.0',
    model_confidence: 75,
    model_trained_at: new Date('2026-08-12'),
  });

  // Update claim with prediction
  await claimRepo.updateDenialPrediction(claimId, {
    estimated_denial_probability: denialProbability,
    estimated_denial_risk: riskLevel,
    denial_risk_factors: JSON.stringify(riskFactors),
    last_denial_prediction_at: new Date(),
  });

  // Log audit event
  await logAuditEvent({
    tenantId,
    userId,
    action: 'denial_predicted',
    entityType: 'claim',
    entityId: claimId,
    after: {
      denialProbability,
      riskLevel,
      riskFactorsCount: riskFactors.length,
    },
  });

  return formatPredictionResponse(prediction);
}

export async function getDenialPrediction(
  claimId: string,
  tenantId: string
): Promise<DenialPredictionResponse | null> {
  const claimRepo = getClaimRepository();
  const predictionRepo = getDenialPredictionRepository();

  // Verify claim exists in tenant
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  const prediction = await predictionRepo.findByClaimId(claimId);
  if (!prediction) {
    return null;
  }

  return formatPredictionResponse(prediction);
}

export async function getRiskAnalysis(
  claimId: string,
  tenantId: string
): Promise<DenialRiskAnalysis> {
  const claimRepo = getClaimRepository();
  const predictionRepo = getDenialPredictionRepository();

  // Verify claim exists in tenant
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  const prediction = await predictionRepo.findByClaimId(claimId);
  if (!prediction) {
    throw new ValidationError('No denial prediction found for claim');
  }

  const recommendations = generateRecommendations(prediction.risk_level, prediction.top_risk_factors);

  return {
    claimId,
    denialProbability: prediction.denial_probability,
    riskLevel: prediction.risk_level,
    riskFactors: prediction.top_risk_factors,
    riskExplanation: prediction.risk_explanation,
    recommendations,
  };
}

export async function recordDenialOutcome(
  claimId: string,
  tenantId: string,
  outcomeStatus: 'PAID' | 'DENIED' | 'PARTIAL_DENIAL' | 'APPEALED' | 'WITHDRAWN',
  options: {
    denialCode?: string;
    denialReason?: string;
    billedAmount?: number;
    paidAmount?: number;
    deniedAmount?: number;
    responseDate?: Date;
  },
  userId: string
): Promise<void> {
  const claimRepo = getClaimRepository();
  const outcomeRepo = getDenialOutcomeRepository();

  // Verify claim exists in tenant
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  // Create denial outcome record
  await outcomeRepo.create({
    claim_id: claimId,
    tenant_id: tenantId,
    outcome_status: outcomeStatus,
    denial_code: options.denialCode,
    denial_reason: options.denialReason,
    billed_amount: options.billedAmount,
    paid_amount: options.paidAmount,
    denied_amount: options.deniedAmount,
    response_date: options.responseDate || new Date(),
    reported_by: userId,
  });

  // Update claim status
  await claimRepo.updateDenialStatus(claimId, outcomeStatus);

  // Log audit event
  await logAuditEvent({
    tenantId,
    userId,
    action: 'denial_outcome_recorded',
    entityType: 'claim',
    entityId: claimId,
    after: {
      outcomeStatus,
      denialCode: options.denialCode,
      deniedAmount: options.deniedAmount,
    },
  });
}

export async function getDenialStats(
  tenantId: string
): Promise<{
  totalClaims: number;
  totalPredictions: number;
  highRiskClaims: number;
  denialStats: any;
}> {
  const claimRepo = getClaimRepository();
  const predictionRepo = getDenialPredictionRepository();
  const outcomeRepo = getDenialOutcomeRepository();

  const allClaims = await claimRepo.listByTenantSimple(tenantId, 10000);
  const stats = await predictionRepo.getStats(tenantId);
  const denialStats = await outcomeRepo.getDeniedClaimsStats(tenantId);

  return {
    totalClaims: allClaims.length,
    totalPredictions: stats.totalPredictions,
    highRiskClaims: stats.highRiskCount,
    denialStats: {
      averageDenialProbability: stats.averageDenialProbability,
      riskDistribution: stats.riskDistribution,
      actualDenials: denialStats,
    },
  };
}

// Helper functions

function analyzeRiskFactors(
  claim: any,
  findings: any[]
): {
  riskFactors: RiskFactor[];
  denialProbability: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  riskExplanation: string;
} {
  const riskFactors: RiskFactor[] = [];
  let totalRiskScore = 0;

  // Analyze validation findings
  const blockingFindings = findings.filter((f) => f.severity === 'BLOCK');
  const errorFindings = findings.filter((f) => f.severity === 'ERROR');
  const warningFindings = findings.filter((f) => f.severity === 'WARNING');

  if (blockingFindings.length > 0) {
    const score = Math.min(blockingFindings.length * 0.3, 1.0);
    riskFactors.push({
      name: `${blockingFindings.length} blocking validation issues`,
      score,
      category: 'validation',
      explanation: 'Blocking issues significantly increase denial risk as they prevent claim submission',
    });
    totalRiskScore += score * 0.4;
  }

  if (errorFindings.length > 2) {
    const score = Math.min(errorFindings.length * 0.15, 1.0);
    riskFactors.push({
      name: `${errorFindings.length} validation errors`,
      score,
      category: 'validation',
      explanation: 'Multiple validation errors indicate coding or data quality issues',
    });
    totalRiskScore += score * 0.3;
  }

  if (warningFindings.length > 5) {
    const score = Math.min(warningFindings.length * 0.05, 0.5);
    riskFactors.push({
      name: `${warningFindings.length} warnings`,
      score,
      category: 'validation',
      explanation: 'Accumulation of warnings may indicate pattern of compliance issues',
    });
    totalRiskScore += score * 0.2;
  }

  // Analyze claim characteristics
  if (!claim.provider_npi || claim.provider_npi === '') {
    riskFactors.push({
      name: 'Missing provider NPI',
      score: 0.25,
      category: 'provider',
      explanation: 'Claims without valid provider NPI are commonly denied',
    });
    totalRiskScore += 0.15;
  }

  if (!claim.coverage_id) {
    riskFactors.push({
      name: 'No active coverage',
      score: 0.35,
      category: 'coverage',
      explanation: 'Claims with no verified coverage are likely to be denied',
    });
    totalRiskScore += 0.25;
  }

  // Calculate final denial probability
  const denialProbability = Math.min(totalRiskScore, 0.95);

  // Determine risk level
  let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  if (denialProbability >= 0.7) {
    riskLevel = 'CRITICAL';
  } else if (denialProbability >= 0.5) {
    riskLevel = 'HIGH';
  } else if (denialProbability >= 0.3) {
    riskLevel = 'MEDIUM';
  } else {
    riskLevel = 'LOW';
  }

  const riskExplanation = `This claim has a ${(denialProbability * 100).toFixed(1)}% estimated denial probability based on ${riskFactors.length} risk factors. ${
    riskFactors.length > 0 ? `Key concerns: ${riskFactors.slice(0, 2).map((f) => f.name).join(', ')}.` : ''
  }`;

  return {
    riskFactors,
    denialProbability,
    riskLevel,
    riskExplanation,
  };
}

function generateRecommendations(
  riskLevel: string,
  riskFactors: RiskFactor[]
): string[] {
  const recommendations: string[] = [];

  if (riskLevel === 'CRITICAL' || riskLevel === 'HIGH') {
    recommendations.push('Review and resolve all blocking validation issues before submission');
    recommendations.push('Verify provider credentials and NPI validity');
    recommendations.push('Confirm patient coverage and authorization status');
  }

  if (riskFactors.some((f) => f.category === 'validation')) {
    recommendations.push('Address validation errors in coding and documentation');
  }

  if (riskFactors.some((f) => f.category === 'coverage')) {
    recommendations.push('Verify and update patient insurance information');
  }

  if (riskFactors.some((f) => f.category === 'provider')) {
    recommendations.push('Confirm provider credentials are current and in-network');
  }

  if (recommendations.length === 0) {
    recommendations.push('Claim appears ready for submission');
  }

  return recommendations;
}

function formatPredictionResponse(prediction: any): DenialPredictionResponse {
  return {
    id: prediction.id,
    claimId: prediction.claim_id,
    denialProbability: prediction.denial_probability,
    riskLevel: prediction.risk_level,
    riskExplanation: prediction.risk_explanation,
    topRiskFactors: prediction.top_risk_factors,
    contributingFindings: prediction.contributing_findings || [],
    modelVersion: prediction.model_version,
    modelConfidence: prediction.model_confidence,
    createdAt: new Date(prediction.created_at).toISOString(),
  };
}
