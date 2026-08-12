export interface User {
  id: string;
  tenantId: string;
  email: string;
  name: string;
  role: 'admin' | 'manager' | 'analyst' | 'reviewer';
  permissions: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface Claim {
  id: string;
  tenantId: string;
  patientId: string;
  encounterId: string;
  providerId: string;
  claimNumber: string;
  status: 'draft' | 'submitted' | 'paid' | 'denied' | 'appealed';
  billedAmount: number;
  paidAmount: number;
  denialStatus?: 'pending' | 'denied' | 'appealed';
  denialPrediction?: {
    riskProbability: number;
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  };
  createdAt: string;
  updatedAt: string;
}

export interface Finding {
  id: string;
  claimId: string;
  findingType: string;
  severity: 'info' | 'warning' | 'error';
  message: string;
  createdAt: string;
}

export interface DenialPrediction {
  id: string;
  claimId: string;
  riskProbability: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  riskFactors: {
    validationScore: number;
    coverageScore: number;
    providerScore: number;
    historicalScore: number;
    documentationScore: number;
  };
  assignedUserId?: string;
  queuePriority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  createdAt: string;
  updatedAt: string;
}

export interface DenialOutcome {
  id: string;
  claimId: string;
  outcome: 'PAID' | 'DENIED' | 'APPEALED' | 'PARTIALLY_PAID';
  denialCode?: string;
  denialReason?: string;
  appealStatus?: 'pending' | 'approved' | 'denied';
  financialImpact: number;
  recordedAt: string;
}

export interface ClaimQueue {
  id: string;
  claimId: string;
  status: 'PENDING' | 'ASSIGNED' | 'IN_PROGRESS' | 'HOLD' | 'COMPLETED' | 'ESCALATED';
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  assignedUserId?: string;
  dueDate: string;
  slaHours: number;
  createdAt: string;
  updatedAt: string;
}

export interface ClaimApproval {
  id: string;
  claimId: string;
  status: 'DRAFT' | 'SUBMITTED_FOR_APPROVAL' | 'APPROVED' | 'REJECTED' | 'WITHDRAWN';
  submittedBy: string;
  submittedAt?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  comments?: string;
  createdAt: string;
}

export interface RevenueLeakage {
  id: string;
  encounterId: string;
  leakageType: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  estimatedAmount: number;
  recoveryStatus: 'identified' | 'in_progress' | 'recovered' | 'written_off';
  recoveredAmount?: number;
  createdAt: string;
}

export interface DashboardMetrics {
  claimsMetrics: {
    totalClaims: number;
    submittedClaims: number;
    paidClaims: number;
    deniedClaims: number;
    averageProcessingDays: number;
    submissionRate: number;
    paymentRate: number;
  };
  denialMetrics: {
    denialRate: number;
    averageRiskProbability: number;
    highRiskClaims: number;
    criticalRiskClaims: number;
    topDenialCodes: Array<{ code: string; count: number; rate: number }>;
  };
  leakageMetrics: {
    totalDetectedLeakage: number;
    totalRecoveredLeakage: number;
    recoveryRate: number;
    highPriorityItems: number;
    topLeakageTypes: Array<{ type: string; count: number; amount: number }>;
  };
  workbenchMetrics: {
    queueSize: number;
    averageTimeInQueue: number;
    slaBreach: number;
    approvalRate: number;
    avgReviewsPerClaim: number;
  };
  financialMetrics: {
    totalBilledAmount: number;
    totalPaidAmount: number;
    collectionRate: number;
    estimatedMonthlyRevenue: number;
    leakageImpact: number;
  };
}

export interface Insight {
  id: string;
  insightType: 'TREND' | 'ANOMALY' | 'PATTERN' | 'RECOMMENDATION' | 'RISK' | 'OPPORTUNITY';
  title: string;
  description: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  potentialImpact: number;
  status: 'NEW' | 'ACKNOWLEDGED' | 'RESOLVED' | 'IGNORED';
  createdAt: string;
}

export interface Forecast {
  metric: string;
  current: number;
  projected30Days: number;
  projected90Days: number;
  trend: 'IMPROVING' | 'DECLINING' | 'STABLE';
  confidence: number;
  basis: string;
}

export interface HealthStatus {
  status: 'HEALTHY' | 'WARNING' | 'CRITICAL';
  score: number;
  issues: string[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
  meta?: {
    timestamp: string;
    requestId: string;
  };
}
