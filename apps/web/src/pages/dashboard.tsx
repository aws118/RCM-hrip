import React, { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuthStore } from '@/stores/auth';
import { useDashboardStore } from '@/stores/dashboard';
import { MainLayout, MetricCard, LoadingSpinner, Alert } from '@/components';

const DashboardPage: React.FC = () => {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const { metrics, insights, health, isLoading, error, fetchMetrics, fetchInsights, fetchHealth } =
    useDashboardStore();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    if (user) {
      fetchMetrics(user.tenantId);
      fetchInsights(user.tenantId);
      fetchHealth(user.tenantId);
    }
  }, [isAuthenticated, user, fetchMetrics, fetchInsights, fetchHealth, router]);

  if (!isAuthenticated || !user) {
    return <LoadingSpinner message="Loading..." />;
  }

  if (isLoading) {
    return (
      <MainLayout>
        <LoadingSpinner message="Loading dashboard..." />
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-2">Real-time healthcare revenue intelligence</p>
        </div>

        {/* Health Status */}
        {health && (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">System Health</h2>
                <p className={`mt-2 text-3xl font-bold ${
                  health.status === 'HEALTHY'
                    ? 'text-green-600'
                    : health.status === 'WARNING'
                      ? 'text-yellow-600'
                      : 'text-red-600'
                }`}>
                  {health.score}/100
                </p>
              </div>
              <div className="text-right">
                <p className={`text-lg font-semibold ${
                  health.status === 'HEALTHY'
                    ? 'text-green-600'
                    : health.status === 'WARNING'
                      ? 'text-yellow-600'
                      : 'text-red-600'
                }`}>
                  {health.status}
                </p>
                {health.issues.length > 0 && (
                  <div className="mt-4">
                    {health.issues.map((issue, i) => (
                      <p key={i} className="text-sm text-gray-600">
                        • {issue}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Error Alert */}
        {error && <Alert type="error" message={error} />}

        {/* Key Metrics */}
        {metrics && (
          <div className="space-y-8">
            {/* Claims Metrics */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Claims Pipeline</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricCard
                  label="Total Claims"
                  value={metrics.claimsMetrics.totalClaims}
                  variant="default"
                />
                <MetricCard
                  label="Submitted"
                  value={`${metrics.claimsMetrics.submissionRate.toFixed(1)}%`}
                  subtext={`${metrics.claimsMetrics.submittedClaims} claims`}
                  variant="success"
                />
                <MetricCard
                  label="Payment Rate"
                  value={`${metrics.claimsMetrics.paymentRate.toFixed(1)}%`}
                  subtext={`${metrics.claimsMetrics.paidClaims} paid`}
                  variant="success"
                />
                <MetricCard
                  label="Processing Days"
                  value={metrics.claimsMetrics.averageProcessingDays.toFixed(1)}
                  variant="default"
                />
              </div>
            </div>

            {/* Financial Metrics */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Financial Performance</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricCard
                  label="Total Billed"
                  value={`$${(metrics.financialMetrics.totalBilledAmount / 1000).toFixed(0)}k`}
                  variant="default"
                />
                <MetricCard
                  label="Total Paid"
                  value={`$${(metrics.financialMetrics.totalPaidAmount / 1000).toFixed(0)}k`}
                  variant="success"
                />
                <MetricCard
                  label="Collection Rate"
                  value={`${metrics.financialMetrics.collectionRate.toFixed(1)}%`}
                  variant="success"
                />
                <MetricCard
                  label="Monthly Revenue"
                  value={`$${(metrics.financialMetrics.estimatedMonthlyRevenue / 1000).toFixed(0)}k`}
                  variant="success"
                />
              </div>
            </div>

            {/* Denial Metrics */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Denial Intelligence</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricCard
                  label="Denial Rate"
                  value={`${metrics.denialMetrics.denialRate.toFixed(1)}%`}
                  variant={metrics.denialMetrics.denialRate > 15 ? 'danger' : 'default'}
                />
                <MetricCard
                  label="High Risk Claims"
                  value={metrics.denialMetrics.highRiskClaims}
                  variant="warning"
                />
                <MetricCard
                  label="Critical Risk"
                  value={metrics.denialMetrics.criticalRiskClaims}
                  variant="danger"
                />
                <MetricCard
                  label="Avg Risk Probability"
                  value={`${(metrics.denialMetrics.averageRiskProbability * 100).toFixed(0)}%`}
                  variant="default"
                />
              </div>
            </div>

            {/* Leakage Metrics */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Revenue Leakage</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricCard
                  label="Detected Leakage"
                  value={`$${(metrics.leakageMetrics.totalDetectedLeakage / 1000).toFixed(0)}k`}
                  variant="warning"
                />
                <MetricCard
                  label="Recovered Amount"
                  value={`$${(metrics.leakageMetrics.totalRecoveredLeakage / 1000).toFixed(0)}k`}
                  variant="success"
                />
                <MetricCard
                  label="Recovery Rate"
                  value={`${metrics.leakageMetrics.recoveryRate.toFixed(1)}%`}
                  variant="success"
                />
                <MetricCard
                  label="High Priority Items"
                  value={metrics.leakageMetrics.highPriorityItems}
                  variant={metrics.leakageMetrics.highPriorityItems > 0 ? 'warning' : 'default'}
                />
              </div>
            </div>

            {/* Workbench Metrics */}
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Workbench Performance</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <MetricCard
                  label="Queue Size"
                  value={metrics.workbenchMetrics.queueSize}
                  variant={metrics.workbenchMetrics.queueSize > 50 ? 'warning' : 'default'}
                />
                <MetricCard
                  label="Avg Time in Queue"
                  value={`${metrics.workbenchMetrics.averageTimeInQueue.toFixed(1)}h`}
                  variant="default"
                />
                <MetricCard
                  label="SLA Breaches"
                  value={metrics.workbenchMetrics.slaBreach}
                  variant={metrics.workbenchMetrics.slaBreach > 0 ? 'warning' : 'default'}
                />
                <MetricCard
                  label="Approval Rate"
                  value={`${metrics.workbenchMetrics.approvalRate.toFixed(1)}%`}
                  variant="success"
                />
              </div>
            </div>
          </div>
        )}

        {/* Recent Insights */}
        {insights.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Recent Insights</h2>
            <div className="space-y-3">
              {insights.slice(0, 5).map((insight) => (
                <div key={insight.id} className="bg-white rounded-lg shadow p-4 border-l-4 border-l-blue-500">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-900">{insight.title}</h3>
                      <p className="text-gray-600 text-sm mt-1">{insight.description}</p>
                    </div>
                    <span
                      className={`text-xs font-semibold px-3 py-1 rounded ${
                        insight.severity === 'CRITICAL'
                          ? 'bg-red-100 text-red-800'
                          : insight.severity === 'HIGH'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {insight.severity}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default DashboardPage;
