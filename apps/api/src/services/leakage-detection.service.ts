import { NotFoundError, ValidationError } from '@hrip/shared';
import { getRevenueLeakageRepository } from '../repositories/revenue-leakage.repository.js';
import { getLeakageAnalyticsRepository } from '../repositories/leakage-analytics.repository.js';
import { getClaimRepository } from '../repositories/claim.repository.js';
import { logAuditEvent } from './auth.service.js';
import { getDatabase } from '@hrip/database';

export interface LeakageDetectionResult {
  id: string;
  leakageType: string;
  estimatedAmount: number;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  confidenceScore: number;
  explanation: string;
  encounterId?: string;
  serviceDate?: string;
  recoveryOptions: string[];
}

export async function analyzeEncounterLeakage(
  encounterId: string,
  tenantId: string,
  userId: string
): Promise<LeakageDetectionResult[]> {
  const db = getDatabase();
  const leakageRepo = getRevenueLeakageRepository();

  // Get encounter with all related data
  const encounter = await db('encounters')
    .where('id', encounterId)
    .where('tenant_id', tenantId)
    .first();

  if (!encounter) {
    throw new NotFoundError('Encounter', encounterId);
  }

  // Get procedures from encounter
  const procedures = await db('procedures').where('claim_id', encounterId);

  // Get charges associated with these procedures
  const charges = await db('charges')
    .whereIn(
      'procedure_id',
      procedures.map((p: any) => p.id)
    );

  // Find unbilled procedures
  const chargedProcedureIds = new Set(charges.map((c: any) => c.procedure_id));
  const unbilledProcedures = procedures.filter((p: any) => !chargedProcedureIds.has(p.id));

  const results: LeakageDetectionResult[] = [];
  const now = new Date();
  const daysSinceService = Math.floor(
    (now.getTime() - new Date(encounter.admission_date).getTime()) / (1000 * 60 * 60 * 24)
  );

  // Detect unbilled procedures
  for (const procedure of unbilledProcedures) {
    const severity = determineSeverity('UNBILLED_PROCEDURE', procedure.amount || 10000, daysSinceService);

    const leakage = await leakageRepo.create({
      tenant_id: tenantId,
      encounter_id: encounterId,
      patient_id: encounter.patient_id,
      leakage_type: 'UNBILLED_PROCEDURE',
      estimated_amount: procedure.amount || 10000,
      severity,
      confidence_score: 0.95,
      clinical_code: procedure.code,
      clinical_description: procedure.description,
      service_date: procedure.service_date,
      explanation: `Procedure ${procedure.code} (${procedure.description}) was documented but no charge was created.`,
      days_since_service: daysSinceService,
    });

    results.push({
      id: leakage.id,
      leakageType: 'UNBILLED_PROCEDURE',
      estimatedAmount: leakage.estimated_amount,
      severity: leakage.severity,
      confidenceScore: leakage.confidence_score,
      explanation: leakage.explanation,
      encounterId: leakage.encounter_id,
      serviceDate: leakage.service_date?.toISOString(),
      recoveryOptions: ['CREATE_NEW_CHARGE', 'CREATE_AMENDMENT_CLAIM'],
    });
  }

  // Log audit event
  await logAuditEvent({
    tenantId,
    userId,
    action: 'encounter_leakage_analyzed',
    entityType: 'encounter',
    entityId: encounterId,
    after: {
      leakagesDetected: results.length,
      totalAmount: results.reduce((sum, r) => sum + r.estimatedAmount, 0),
    },
  });

  return results;
}

export async function analyzePatientLeakage(
  patientId: string,
  tenantId: string,
  userId: string
): Promise<LeakageDetectionResult[]> {
  const db = getDatabase();
  const leakageRepo = getRevenueLeakageRepository();

  // Get all encounters for patient
  const encounters = await db('encounters')
    .where('patient_id', patientId)
    .where('tenant_id', tenantId);

  const results: LeakageDetectionResult[] = [];

  // Analyze each encounter
  for (const encounter of encounters) {
    const encounterLeakages = await analyzeEncounterLeakage(encounter.id, tenantId, userId);
    results.push(...encounterLeakages);
  }

  return results;
}

export async function identifyMissingCharges(
  tenantId: string,
  daysThreshold: number = 30
): Promise<LeakageDetectionResult[]> {
  const db = getDatabase();
  const leakageRepo = getRevenueLeakageRepository();

  // Find encounters without any charges older than threshold
  const encounters = await db('encounters')
    .where('tenant_id', tenantId)
    .where('admission_date', '<', new Date(Date.now() - daysThreshold * 24 * 60 * 60 * 1000));

  const results: LeakageDetectionResult[] = [];
  const now = new Date();

  for (const encounter of encounters) {
    // Check if encounter has any charges
    const charges = await db('charges')
      .leftJoin('procedures', 'charges.procedure_id', '=', 'procedures.id')
      .where('procedures.claim_id', encounter.id);

    if (charges.length === 0) {
      const daysSinceService = Math.floor(
        (now.getTime() - new Date(encounter.admission_date).getTime()) / (1000 * 60 * 60 * 24)
      );

      const leakage = await leakageRepo.create({
        tenant_id: tenantId,
        encounter_id: encounter.id,
        patient_id: encounter.patient_id,
        leakage_type: 'MISSING_CHARGE',
        estimated_amount: 15000, // Average estimate
        severity: 'HIGH',
        confidence_score: 0.8,
        explanation: `Encounter ${encounter.id} has no associated charges despite documented procedures.`,
        days_since_service: daysSinceService,
      });

      results.push({
        id: leakage.id,
        leakageType: 'MISSING_CHARGE',
        estimatedAmount: leakage.estimated_amount,
        severity: leakage.severity,
        confidenceScore: leakage.confidence_score,
        explanation: leakage.explanation,
        encounterId: leakage.encounter_id,
        recoveryOptions: ['REVIEW_CLINICAL_RECORDS', 'CREATE_CHARGES'],
      });
    }
  }

  return results;
}

export async function analyzeClaimCoverage(
  claimId: string,
  tenantId: string,
  userId: string
): Promise<LeakageDetectionResult[]> {
  const db = getDatabase();
  const claimRepo = getClaimRepository();
  const leakageRepo = getRevenueLeakageRepository();

  // Get claim
  const claim = await claimRepo.findById(claimId, tenantId);
  if (!claim) {
    throw new NotFoundError('Claim', claimId);
  }

  const results: LeakageDetectionResult[] = [];

  // Get all encounter procedures
  const allProcedures = await db('procedures').where('claim_id', claim.encounter_id);

  // Get procedures included in claim
  const claimProcedures = await db('procedures').where('claim_id', claimId);
  const claimedProcedureIds = new Set(claimProcedures.map((p: any) => p.id));

  // Find unclaimed procedures
  const unclaimedProcedures = allProcedures.filter((p: any) => !claimedProcedureIds.has(p.id));

  const now = new Date();
  const daysSinceService = Math.floor(
    (now.getTime() - new Date(claim.admission_date).getTime()) / (1000 * 60 * 60 * 24)
  );

  for (const procedure of unclaimedProcedures) {
    const leakage = await leakageRepo.create({
      tenant_id: tenantId,
      encounter_id: claim.encounter_id,
      patient_id: claim.patient_id,
      claim_id: claimId,
      leakage_type: 'CHARGE_NOT_CLAIMED',
      estimated_amount: 5000,
      severity: 'MEDIUM',
      confidence_score: 0.85,
      clinical_code: procedure.code,
      clinical_description: procedure.description,
      explanation: `Procedure ${procedure.code} has a charge but was not included in claim ${claimId}.`,
      days_since_service: daysSinceService,
    });

    results.push({
      id: leakage.id,
      leakageType: 'CHARGE_NOT_CLAIMED',
      estimatedAmount: leakage.estimated_amount,
      severity: leakage.severity,
      confidenceScore: leakage.confidence_score,
      explanation: leakage.explanation,
      recoveryOptions: ['SUBMIT_AMENDED_CLAIM', 'SUBMIT_NEW_CLAIM'],
    });
  }

  return results;
}

export async function generateLeakageReport(
  tenantId: string,
  userId: string
): Promise<{
  totalEstimatedLeakage: number;
  totalRecovered: number;
  recoveryPotential: number;
  byType: Record<string, { count: number; amount: number }>;
  bySeverity: Record<string, { count: number; amount: number }>;
  recommendations: string[];
}> {
  const leakageRepo = getRevenueLeakageRepository();
  const analyticsRepo = getLeakageAnalyticsRepository();

  const stats = await leakageRepo.getLeakageStats(tenantId);

  // Create analytics record
  const analytics = await analyticsRepo.create({
    tenant_id: tenantId,
    analysis_date: new Date(),
    period_type: 'MONTHLY',
    total_encounters: 0, // Would be fetched from actual data
    total_leakages_detected: stats.totalDetected,
    leakages_under_review: 0,
    leakages_recovered: Object.values(stats.byStatus)
      .find((s: any) => s.count)
      ?.count || 0,
    total_estimated_leakage: stats.totalEstimatedAmount,
    total_recovered_amount: stats.totalRecovered,
    total_pending_recovery: stats.totalEstimatedAmount - stats.totalRecovered,
    leakage_by_type: stats.byType,
    leakage_by_severity: stats.bySeverity,
    recovery_rate_pct: stats.recoveryRate,
    avg_days_to_recovery: stats.avgDaysToRecovery,
    analyzed_by: userId,
  });

  // Generate recommendations
  const recommendations: string[] = [];

  if (stats.totalDetected > 10) {
    recommendations.push('Establish regular revenue cycle audits to proactively detect leakage');
  }

  const highSeverity = stats.bySeverity['CRITICAL']?.count || 0;
  if (highSeverity > 0) {
    recommendations.push(`Prioritize recovery of ${highSeverity} critical-severity items (highest impact)`);
  }

  const unbilledCount = stats.byType['UNBILLED_PROCEDURE']?.count || 0;
  if (unbilledCount > 0) {
    recommendations.push(
      `Address billing workflow - ${unbilledCount} procedures documented but not charged`
    );
  }

  if (stats.recoveryRate < 50) {
    recommendations.push('Implement structured recovery process for detected leakage items');
  }

  // Log audit
  await logAuditEvent({
    tenantId,
    userId,
    action: 'leakage_report_generated',
    entityType: 'leakage_analysis',
    entityId: analytics.id,
    after: {
      totalEstimatedLeakage: stats.totalEstimatedAmount,
      itemsDetected: stats.totalDetected,
      recoveryRate: stats.recoveryRate,
    },
  });

  return {
    totalEstimatedLeakage: stats.totalEstimatedAmount,
    totalRecovered: stats.totalRecovered,
    recoveryPotential: stats.totalEstimatedAmount - stats.totalRecovered,
    byType: stats.byType,
    bySeverity: stats.bySeverity,
    recommendations,
  };
}

export async function approveLeakageRecovery(
  leakageId: string,
  tenantId: string,
  userId: string,
  recoveryMethod: string
): Promise<void> {
  const leakageRepo = getRevenueLeakageRepository();

  const leakage = await leakageRepo.findById(leakageId);
  if (!leakage) {
    throw new NotFoundError('Leakage', leakageId);
  }

  await leakageRepo.updateStatus(
    leakageId,
    'APPROVED_FOR_RECOVERY',
    userId,
    `Recovery method: ${recoveryMethod}`
  );

  await logAuditEvent({
    tenantId,
    userId,
    action: 'leakage_recovery_approved',
    entityType: 'revenue_leakage',
    entityId: leakageId,
    after: {
      leakageType: leakage.leakage_type,
      estimatedAmount: leakage.estimated_amount,
      recoveryMethod,
    },
  });
}

export async function recordLeakageRecovery(
  leakageId: string,
  tenantId: string,
  userId: string,
  recoveredAmount: number,
  recoveryMethod: string
): Promise<void> {
  const leakageRepo = getRevenueLeakageRepository();

  const leakage = await leakageRepo.findById(leakageId);
  if (!leakage) {
    throw new NotFoundError('Leakage', leakageId);
  }

  await leakageRepo.recordRecovery(leakageId, recoveredAmount, recoveryMethod);

  await logAuditEvent({
    tenantId,
    userId,
    action: 'leakage_recovered',
    entityType: 'revenue_leakage',
    entityId: leakageId,
    after: {
      leakageType: leakage.leakage_type,
      estimatedAmount: leakage.estimated_amount,
      recoveredAmount,
      method: recoveryMethod,
    },
  });
}

function determineSeverity(
  leakageType: string,
  estimatedAmount: number,
  daysSinceService: number
): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
  // Amount-based scoring
  if (estimatedAmount > 50000) {
    return 'CRITICAL';
  }
  if (estimatedAmount > 20000) {
    return 'HIGH';
  }
  if (estimatedAmount > 5000) {
    return 'MEDIUM';
  }

  // Age-based adjustment (older = higher severity due to statute limitations)
  if (daysSinceService > 365) {
    // Over 1 year old, moving toward statute limit
    if (estimatedAmount > 1000) return 'MEDIUM';
    return 'LOW';
  }

  return 'LOW';
}
