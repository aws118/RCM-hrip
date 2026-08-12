import React, { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useAuthStore } from '@/stores/auth';
import { useDashboardStore } from '@/stores/dashboard';
import { MainLayout, LoadingSpinner, Alert } from '@/components';

const InsightsPage: React.FC = () => {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const { insights, isLoading, error, fetchInsights } = useDashboardStore();

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    if (user) {
      fetchInsights(user.tenantId);
    }
  }, [isAuthenticated, user, fetchInsights, router]);

  if (!isAuthenticated || !user) {
    return <LoadingSpinner message="Loading..." />;
  }

  if (isLoading) {
    return (
      <MainLayout>
        <LoadingSpinner message="Loading insights..." />
      </MainLayout>
    );
  }

  const insightsByType = {
    TREND: insights.filter((i) => i.insightType === 'TREND'),
    ANOMALY: insights.filter((i) => i.insightType === 'ANOMALY'),
    OPPORTUNITY: insights.filter((i) => i.insightType === 'OPPORTUNITY'),
    RISK: insights.filter((i) => i.insightType === 'RISK'),
    PATTERN: insights.filter((i) => i.insightType === 'PATTERN'),
    RECOMMENDATION: insights.filter((i) => i.insightType === 'RECOMMENDATION'),
  };

  const getInsightIcon = (type: string) => {
    const icons: Record<string, string> = {
      TREND: '📈',
      ANOMALY: '⚠️',
      OPPORTUNITY: '💡',
      RISK: '🚨',
      PATTERN: '🔄',
      RECOMMENDATION: '✓',
    };
    return icons[type] || '•';
  };

  const getSeverityColor = (severity: string) => {
    const colors: Record<string, string> = {
      CRITICAL: 'bg-red-100 text-red-800 border-l-red-500',
      HIGH: 'bg-yellow-100 text-yellow-800 border-l-yellow-500',
      MEDIUM: 'bg-blue-100 text-blue-800 border-l-blue-500',
      LOW: 'bg-gray-100 text-gray-800 border-l-gray-500',
    };
    return colors[severity] || colors.LOW;
  };

  return (
    <MainLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-bold text-gray-900">Healthcare Insights</h1>
          <p className="text-gray-600 mt-2">AI-generated insights and recommendations</p>
        </div>

        {/* Error Alert */}
        {error && <Alert type="error" message={error} />}

        {/* Summary */}
        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-sm">Total Insights</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{insights.length}</p>
          </div>
          {Object.entries(insightsByType).map(([type, items]) => (
            <div key={type} className="bg-white rounded-lg shadow p-4">
              <p className="text-gray-600 text-sm">{type}</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{items.length}</p>
            </div>
          ))}
        </div>

        {/* Insights by Type */}
        {Object.entries(insightsByType).map(([type, items]) => (
          items.length > 0 && (
            <div key={type}>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                {getInsightIcon(type)} {type.charAt(0) + type.slice(1).toLowerCase()} Insights
              </h2>
              <div className="space-y-4">
                {items.map((insight) => (
                  <div
                    key={insight.id}
                    className={`rounded-lg shadow p-6 border-l-4 ${getSeverityColor(insight.severity)}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold">{insight.title}</h3>
                        <p className="text-sm mt-2">{insight.description}</p>
                        {insight.potentialImpact > 0 && (
                          <p className="text-sm font-semibold mt-3">
                            💰 Potential Impact: ${insight.potentialImpact.toLocaleString()}
                          </p>
                        )}
                      </div>
                      <div className="ml-4 text-right">
                        <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold`}>
                          {insight.severity}
                        </span>
                        <p className="text-xs text-gray-600 mt-2">
                          {new Date(insight.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        ))}

        {/* Empty State */}
        {insights.length === 0 && (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <p className="text-gray-600 text-lg">No insights available yet</p>
            <p className="text-gray-500 mt-2">Insights will be generated as data accumulates</p>
          </div>
        )}
      </div>
    </MainLayout>
  );
};

export default InsightsPage;
