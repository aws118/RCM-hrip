import { ReactElement } from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Create a custom render function that includes providers
export function renderWithProviders(
  ui: ReactElement,
  {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    }),
    ...renderOptions
  }: Omit<RenderOptions, 'wrapper'> & { queryClient?: QueryClient } = {}
) {
  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    );
  }

  return { ...render(ui, { wrapper: Wrapper, ...renderOptions }), queryClient };
}

// Mock API responses
export const mockApiResponses = {
  successResponse: <T,>(data: T) => ({
    success: true,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      requestId: 'test-request-id',
    },
  }),

  errorResponse: (code: string, message: string) => ({
    success: false,
    error: {
      code,
      message,
      details: {},
    },
  }),
};

// Mock data factories
export const mockDataFactories = {
  createMockUser: (overrides = {}) => ({
    id: 'user-123',
    tenantId: 'tenant-123',
    email: 'test@example.com',
    name: 'Test User',
    role: 'analyst' as const,
    permissions: ['claims:view', 'claims:edit'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  }),

  createMockClaim: (overrides = {}) => ({
    id: 'claim-123',
    tenantId: 'tenant-123',
    patientId: 'patient-123',
    encounterId: 'encounter-123',
    providerId: 'provider-123',
    claimNumber: 'CLM-001',
    status: 'submitted' as const,
    billedAmount: 10000,
    paidAmount: 9500,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  }),

  createMockDenialPrediction: (overrides = {}) => ({
    id: 'pred-123',
    claimId: 'claim-123',
    riskProbability: 0.45,
    riskLevel: 'MEDIUM' as const,
    riskFactors: {
      validationScore: 0.4,
      coverageScore: 0.5,
      providerScore: 0.3,
      historicalScore: 0.2,
      documentationScore: 0.6,
    },
    queuePriority: 'NORMAL' as const,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  }),

  createMockMetrics: (overrides = {}) => ({
    claimsMetrics: {
      totalClaims: 342,
      submittedClaims: 310,
      paidClaims: 290,
      deniedClaims: 20,
      averageProcessingDays: 5,
      submissionRate: 90.6,
      paymentRate: 93.5,
    },
    denialMetrics: {
      denialRate: 6.5,
      averageRiskProbability: 0.38,
      highRiskClaims: 28,
      criticalRiskClaims: 5,
      topDenialCodes: [
        { code: 'COB', count: 12, rate: 3.5 },
        { code: 'AUTH', count: 8, rate: 2.3 },
      ],
    },
    leakageMetrics: {
      totalDetectedLeakage: 245000,
      totalRecoveredLeakage: 85000,
      recoveryRate: 34.7,
      highPriorityItems: 5,
      topLeakageTypes: [
        { type: 'UNBILLED_PROCEDURE', count: 45, amount: 120000 },
      ],
    },
    workbenchMetrics: {
      queueSize: 23,
      averageTimeInQueue: 2.5,
      slaBreach: 2,
      approvalRate: 87.3,
      avgReviewsPerClaim: 1.8,
    },
    financialMetrics: {
      totalBilledAmount: 8500000,
      totalPaidAmount: 7895000,
      collectionRate: 92.9,
      estimatedMonthlyRevenue: 425000,
      leakageImpact: 2.88,
    },
    ...overrides,
  }),

  createMockInsight: (overrides = {}) => ({
    id: 'insight-123',
    insightType: 'TREND' as const,
    title: 'Elevated Denial Rate Detected',
    description: 'Denial rate is 6.5%, above historical average',
    severity: 'HIGH' as const,
    potentialImpact: 42500,
    status: 'NEW' as const,
    createdAt: new Date().toISOString(),
    ...overrides,
  }),
};
