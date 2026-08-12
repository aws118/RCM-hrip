import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/auth';
import { MainLayout, LoadingSpinner, Alert, Button } from '@/components';
import { apiClient } from '@/lib/api-client';
import { RevenueLeakage } from '@/types';

const LeakageDetectionPage: React.FC = () => {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const [severityFilter, setSeverityFilter] = useState<string>('all');

  const { data, isLoading, error } = useQuery({
    queryKey: ['revenue-leakage', severityFilter],
    queryFn: async () => {
      const response = await apiClient.get<{ leakages: RevenueLeakage[] }>(
        '/leakage/leakages'
      );
      return response.data?.leakages || [];
    },
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  if (!isAuthenticated) {
    return <LoadingSpinner message="Loading..." />;
  }

  if (isLoading) {
    return (
      <MainLayout>
        <LoadingSpinner message="Loading leakage data..." />
      </MainLayout>
    );
  }

  const leakages = data || [];
  const filteredLeakages = leakages.filter((l) => {
    if (severityFilter === 'all') return true;
    return l.severity === severityFilter.toUpperCase();
  });

  const totalDetected = leakages.reduce((sum, l) => sum + l.estimatedAmount, 0);
  const totalRecovered = leakages.reduce((sum, l) => sum + (l.recoveredAmount || 0), 0);
  const totalIdentified = leakages.filter((l) => l.recoveryStatus === 'identified').length;

  const severityColors: Record<string, string> = {
    LOW: 'bg-green-100 text-green-800',
    MEDIUM: 'bg-yellow-100 text-yellow-800',
    HIGH: 'bg-orange-100 text-orange-800',
    CRITICAL: 'bg-red-100 text-red-800',
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-gray-900">Revenue Leakage Detection</h1>
            <p className="text-gray-600 mt-2">Identify and recover unbilled and underpaid claims</p>
          </div>
          <Button variant="primary">Scan for Leakage</Button>
        </div>

        {/* Error Alert */}
        {error && <Alert type="error" message="Failed to load leakage data" />}

        {/* Financial Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg shadow p-4 border-l-4 border-l-orange-500">
            <p className="text-gray-600 text-sm">Total Detected Leakage</p>
            <p className="text-2xl font-bold text-orange-600 mt-1">
              ${(totalDetected / 1000).toFixed(0)}k
            </p>
          </div>
          <div className="bg-white rounded-lg shadow p-4 border-l-4 border-l-green-500">
            <p className="text-gray-600 text-sm">Total Recovered</p>
            <p className="text-2xl font-bold text-green-600 mt-1">
              ${(totalRecovered / 1000).toFixed(0)}k
            </p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-sm">Recovery Rate</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">
              {totalDetected > 0 ? ((totalRecovered / totalDetected) * 100).toFixed(1) : 0}%
            </p>
          </div>
          <div className="bg-white rounded-lg shadow p-4 border-l-4 border-l-yellow-500">
            <p className="text-gray-600 text-sm">Items to Review</p>
            <p className="text-2xl font-bold text-yellow-600 mt-1">{totalIdentified}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-end gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Severity</label>
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Severities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <Button variant="secondary" onClick={() => setSeverityFilter('all')}>
              Clear
            </Button>
          </div>
        </div>

        {/* Leakage Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          {filteredLeakages.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-gray-600">No leakage items found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-100 border-b border-gray-300">
                    <th className="px-6 py-3 text-left">Encounter ID</th>
                    <th className="px-6 py-3 text-left">Type</th>
                    <th className="px-6 py-3 text-left">Severity</th>
                    <th className="px-6 py-3 text-right">Estimated Amount</th>
                    <th className="px-6 py-3 text-right">Recovered</th>
                    <th className="px-6 py-3 text-left">Status</th>
                    <th className="px-6 py-3 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLeakages.map((leakage) => (
                    <tr key={leakage.id} className="border-b border-gray-200 hover:bg-gray-50">
                      <td className="px-6 py-4 font-semibold text-gray-900">
                        {leakage.encounterId}
                      </td>
                      <td className="px-6 py-4">{leakage.leakageType}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${severityColors[leakage.severity]}`}
                        >
                          {leakage.severity}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right font-semibold">
                        ${leakage.estimatedAmount.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        ${(leakage.recoveredAmount || 0).toFixed(2)}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`text-sm font-medium ${
                            leakage.recoveryStatus === 'recovered'
                              ? 'text-green-600'
                              : leakage.recoveryStatus === 'identified'
                                ? 'text-yellow-600'
                                : 'text-gray-600'
                          }`}
                        >
                          {leakage.recoveryStatus.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => router.push(`/leakage/${leakage.id}`)}
                          className="text-blue-600 hover:text-blue-800 font-medium text-sm"
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
};

export default LeakageDetectionPage;
