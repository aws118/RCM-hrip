import { NotFoundError } from '@hrip/shared';
import { getDatabase } from '@hrip/database';
import { logAuditEvent } from './auth.service.js';

export interface DashboardMetrics {
  claimsMetrics: {
    totalClaims: number;
    submittedClaims: number;
    paidClaims: number;
    deniedClaims: number;
    averageProcessingDays: number;
    submissionRate: number; // percentage
    paymentRate: number; // percentage
  };
  denialMetrics: {
    denialRate: number; // percentage
    averageRiskProbability: number;
    highRiskClaims: number;
    criticalRiskClaims: number;
    topDenialCodes: Array<{ code: string; count: number; rate: number }>;
  };
  leakageMetrics: {
    totalDetectedLeakage: number; // in dollars
    totalRecoveredLeakage: number;
    recoveryRate: number; // percentage
    highPriorityItems: number;
    topLeakageTypes: Array<{ type: string; count: number; amount: number }>;
  };
  workbenchMetrics: {
    queueSize: number;
    averageTimeInQueue: number;
    slaBreach: number;
    approvalRate: number; // percentage
    avgReviewsPerClaim: number;
  };
  financialMetrics: {
    totalBilledAmount: number;
    totalPaidAmount: number;
    collectionRate: number; // percentage
    estimatedMonthlyRevenue: number;
    leakageImpact: number; // percentage of revenue
  };
}

export interface Insight {
  id: string;
  insightType: string;
  title: string;
  description: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  potentialImpact?: number;
  status: string;
  createdAt: string;
}

export interface Forecast {
  metric: string;
  current: number;
  projected30Days: number;
  projected90Days: number;
  trend: 'IMPROVING' | 'DECLINING' | 'STABLE';
  confidence: number; // 0-1
  basis: string;
}

export async function calculateDashboardMetrics(tenantId: string): Promise<DashboardMetrics> {
  const db = getDatabase();

  // Claims metrics
  const allClaims = await db('claims').where('tenant_id', tenantId);
  const submittedClaims = allClaims.filter((c: any) => c.denial_status !== 'NOT_SUBMITTED');
  const paidClaims = allClaims.filter((c: any) => c.denial_status === 'PAID');
  const deniedClaims = allClaims.filter((c: any) => c.denial_status === 'DENIED');

  const avgProcessingDays =
    allClaims.length > 0
      ? allClaims.reduce((sum: number, c: any) => {
          const created = new Date(c.created_at).getTime();
          const updated = new Date(c.updated_at).getTime();
          return sum + (updated - created) / (1000 * 60 * 60 * 24);
        }, 0) / allClaims.length
      : 0;

  // Denial metrics
  const predictions = await db('denial_predictions').where('tenant_id', tenantId);
  const avgRiskProbability =
    predictions.length > 0
      ? predictions.reduce((sum: number, p: any) => sum + p.denial_probability, 0) /
        predictions.length
      : 0;
  const highRiskClaims = predictions.filter((p: any) => p.risk_level === 'HIGH').length;
  const criticalRiskClaims = predictions.filter((p: any) => p.risk_level === 'CRITICAL').length;

  // Leakage metrics
  const leakages = await db('revenue_leakage').where('tenant_id', tenantId);
  const totalEstimatedLeakage = leakages.reduce((sum: number, l: any) => sum + l.estimated_amount, 0);
  const recoveredLeakage = leakages
    .filter((l: any) => l.recovered_amount)
    .reduce((sum: number, l: any) => sum + (l.recovered_amount || 0), 0);

  // Queue metrics
  const queue = await db('claim_queue').where('tenant_id', tenantId);
  const inProgress = queue.filter((q: any) => q.queue_status === 'IN_PROGRESS');
  const avgTimeInQueue =
    inProgress.length > 0
      ? inProgress.reduce((sum: number, q: any) => sum + (q.total_time_seconds || 0), 0) /
        inProgress.length /
        3600
      : 0;
  const slaBreach = queue.filter((q: any) => q.sla_breached).length;

  // Financial metrics
  const charges = await db('charges').where('tenant_id', tenantId);
  const totalBilledAmount = charges.reduce((sum: number, c: any) => sum + c.amount, 0);
  const totalPaidAmount = paidClaims.reduce((sum: number, c: any) => sum + (c.amount || 0), 0);

  return {
    claimsMetrics: {
      totalClaims: allClaims.length,
      submittedClaims: submittedClaims.length,
      paidClaims: paidClaims.length,
      deniedClaims: deniedClaims.length,
      averageProcessingDays: Math.round(avgProcessingDays),
      submissionRate: allClaims.length > 0 ? (submittedClaims.length / allClaims.length) * 100 : 0,
      paymentRate: submittedClaims.length > 0 ? (paidClaims.length / submittedClaims.length) * 100 : 0,
    },
    denialMetrics: {
      denialRate:
        submittedClaims.length > 0 ? (deniedClaims.length / submittedClaims.length) * 100 : 0,
      averageRiskProbability: avgRiskProbability,
      highRiskClaims,
      criticalRiskClaims,
      topDenialCodes: [],
    },
    leakageMetrics: {
      totalDetectedLeakage: totalEstimatedLeakage / 100, // Convert to dollars
      totalRecoveredLeakage: recoveredLeakage / 100,
      recoveryRate:
        totalEstimatedLeakage > 0 ? (recoveredLeakage / totalEstimatedLeakage) * 100 : 0,
      highPriorityItems: leakages.filter((l: any) => ['CRITICAL', 'HIGH'].includes(l.severity))
        .length,
      topLeakageTypes: [],
    },
    workbenchMetrics: {
      queueSize: queue.filter((q: any) => q.queue_status === 'PENDING').length,
      averageTimeInQueue: avgTimeInQueue,
      slaBreach,
      approvalRate: 0,
      avgReviewsPerClaim: 0,
    },
    financialMetrics: {
      totalBilledAmount: totalBilledAmount / 100,
      totalPaidAmount: totalPaidAmount / 100,
      collectionRate: totalBilledAmount > 0 ? (totalPaidAmount / totalBilledAmount) * 100 : 0,
      estimatedMonthlyRevenue: (totalBilledAmount / allClaims.length) * 30 / 100,
      leakageImpact: totalBilledAmount > 0 ? (totalEstimatedLeakage / totalBilledAmount) * 100 : 0,
    },
  };
}

export async function generateInsights(tenantId: string, userId: string): Promise<Insight[]> {
  const db = getDatabase();
  const metrics = await calculateDashboardMetrics(tenantId);
  const insights: Insight[] = [];

  // Insight 1: High denial rate
  if (metrics.denialMetrics.denialRate > 15) {
    insights.push({
      id: generateId(),
      insightType: 'TREND',
      title: 'Elevated Denial Rate Detected',
      description: `Denial rate is ${metrics.denialMetrics.denialRate.toFixed(1)}%, above industry average of 12-15%`,
      severity: metrics.denialMetrics.denialRate > 25 ? 'CRITICAL' : 'HIGH',
      potentialImpact: metrics.financialMetrics.estimatedMonthlyRevenue * 0.1,
      status: 'NEW',
      createdAt: new Date().toISOString(),
    });
  }

  // Insight 2: Revenue leakage
  if (metrics.leakageMetrics.totalDetectedLeakage > 100000) {
    insights.push({
      id: generateId(),
      insightType: 'OPPORTUNITY',
      title: 'Significant Revenue Recovery Potential',
      description: `$${metrics.leakageMetrics.totalDetectedLeakage.toFixed(0)} in detected leakage with ${metrics.leakageMetrics.recoveryRate.toFixed(1)}% recovery rate`,
      severity: 'HIGH',
      potentialImpact: metrics.leakageMetrics.totalDetectedLeakage * 0.5,
      status: 'NEW',
      createdAt: new Date().toISOString(),
    });
  }

  // Insight 3: Queue backlog
  if (metrics.workbenchMetrics.queueSize > 50) {
    insights.push({
      id: generateId(),
      insightType: 'RISK',
      title: 'Queue Backlog Building',
      description: `${metrics.workbenchMetrics.queueSize} claims pending review (${metrics.workbenchMetrics.averageTimeInQueue.toFixed(1)} hours avg)`,
      severity: 'MEDIUM',
      status: 'NEW',
      createdAt: new Date().toISOString(),
    });
  }

  // Insight 4: Collection efficiency
  if (metrics.financialMetrics.collectionRate < 85) {
    insights.push({
      id: generateId(),
      insightType: 'RECOMMENDATION',
      title: 'Collection Rate Below Target',
      description: `Collection rate is ${metrics.financialMetrics.collectionRate.toFixed(1)}%. Industry target is 90%+`,
      severity: 'MEDIUM',
      potentialImpact: metrics.financialMetrics.estimatedMonthlyRevenue * 0.05,
      status: 'NEW',
      createdAt: new Date().toISOString(),
    });
  }

  // Log audit event
  await logAuditEvent({
    tenantId,
    userId,
    action: 'insights_generated',
    entityType: 'intelligence',
    entityId: `insights_${Date.now()}`,
    after: {
      insightCount: insights.length,
      criticalCount: insights.filter((i) => i.severity === 'CRITICAL').length,
    },
  });

  return insights;
}

export async function generateForecast(
  tenantId: string,
  metricName: string,
  daysOfHistory: number = 90
): Promise<Forecast> {
  const db = getDatabase();

  // Fetch historical data based on metric
  let currentValue = 0;
  let trend: 'IMPROVING' | 'DECLINING' | 'STABLE' = 'STABLE';
  let basis = '';

  switch (metricName) {
    case 'denial_rate':
      const denialHistory = await db('leakage_analytics')
        .where('tenant_id', tenantId)
        .orderBy('analysis_date', 'desc')
        .limit(Math.ceil(daysOfHistory / 30)); // Monthly data

      if (denialHistory.length > 0) {
        currentValue = denialHistory[0].total_estimated_leakage || 0;
        const previous =
          denialHistory.length > 1
            ? denialHistory[1].total_estimated_leakage || 0
            : currentValue;
        trend = currentValue < previous ? 'IMPROVING' : currentValue > previous ? 'DECLINING' : 'STABLE';
        basis = `Based on ${denialHistory.length} months of historical data`;
      }
      break;

    case 'recovery_rate':
      const recoveryHistory = await db('leakage_analytics')
        .where('tenant_id', tenantId)
        .orderBy('analysis_date', 'desc')
        .limit(Math.ceil(daysOfHistory / 30));

      if (recoveryHistory.length > 0) {
        currentValue = recoveryHistory[0].recovery_rate_pct || 0;
        basis = `Based on recovery trends from ${recoveryHistory.length} months`;
      }
      break;

    case 'submission_rate':
      const submissionHistory = await db('claims')
        .where('tenant_id', tenantId);

      if (submissionHistory.length > 0) {
        const submitted = submissionHistory.filter((c: any) => c.denial_status !== 'NOT_SUBMITTED');
        currentValue = (submitted.length / submissionHistory.length) * 100;
        basis = `Based on ${submissionHistory.length} recent claims`;
      }
      break;
  }

  // Simple linear projection
  const projected30 = currentValue * (trend === 'IMPROVING' ? 1.05 : trend === 'DECLINING' ? 0.95 : 1.0);
  const projected90 = currentValue * (trend === 'IMPROVING' ? 1.15 : trend === 'DECLINING' ? 0.85 : 1.0);

  return {
    metric: metricName,
    current: currentValue,
    projected30Days: projected30,
    projected90Days: projected90,
    trend,
    confidence: 0.65,
    basis,
  };
}

export async function getExecutiveSummary(tenantId: string) {
  const metrics = await calculateDashboardMetrics(tenantId);

  return {
    snapshot: {
      totalClaims: metrics.claimsMetrics.totalClaims,
      submissionRate: metrics.claimsMetrics.submissionRate.toFixed(1),
      paymentRate: metrics.claimsMetrics.paymentRate.toFixed(1),
      denialRate: metrics.denialMetrics.denialRate.toFixed(1),
      collectionRate: metrics.financialMetrics.collectionRate.toFixed(1),
    },
    financialSummary: {
      totalBilled: metrics.financialMetrics.totalBilledAmount,
      totalPaid: metrics.financialMetrics.totalPaidAmount,
      estimatedMonthlyRevenue: metrics.financialMetrics.estimatedMonthlyRevenue,
      leakagePercentage: metrics.financialMetrics.leakageImpact.toFixed(2),
    },
    riskAssessment: {
      highRiskClaims: metrics.denialMetrics.highRiskClaims,
      criticalRiskClaims: metrics.denialMetrics.criticalRiskClaims,
      slaBreach: metrics.workbenchMetrics.slaBreach,
      queueBacklog: metrics.workbenchMetrics.queueSize,
    },
    recoveryOpportunities: {
      totalDetected: metrics.leakageMetrics.totalDetectedLeakage,
      recovered: metrics.leakageMetrics.totalRecoveredLeakage,
      recoveryRate: metrics.leakageMetrics.recoveryRate.toFixed(1),
      highPriority: metrics.leakageMetrics.highPriorityItems,
    },
  };
}

function generateId(): string {
  return `insight_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
