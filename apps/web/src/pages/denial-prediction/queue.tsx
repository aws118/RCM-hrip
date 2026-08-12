import React, { useEffect } from 'react';
import { useRouter } from 'next/router';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/auth';
import { MainLayout, LoadingSpinner, Alert, Button } from '@/components';
import { apiClient } from '@/lib/api-client';
import { DenialPrediction } from '@/types';

const DenialPredictionQueuePage: React.FC = () => {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();

  const { data, isLoading, error } = useQuery({
    queryKey: ['denial-predictions'],
    queryFn: async () => {
      const response = await apiClient.get<{ predictions: DenialPrediction[] }>(
        '/denial-prediction'
      );
      return response.data?.predictions || [];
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
        <LoadingSpinner message="Loading denial predictions..." />
      </MainLayout>
    );
  }

  const predictions = data || [];
  const criticalCount = predictions.filter((p) => p.riskLevel === 'CRITICAL').length;
  const highCount = predictions.filter((p) => p.riskLevel === 'HIGH').length;

  const riskLevelColors: Record<string, string> = {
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
            <h1 className="text-4xl font-bold text-gray-900">Denial Predictions</h1>
            <p className="text-gray-600 mt-2">AI-powered denial risk predictions</p>
          </div>
        </div>

        {/* Error Alert */}
        {error && <Alert type="error" message="Failed to load predictions" />}

        {/* Risk Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-sm">Total Predictions</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{predictions.length}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-4 border-l-4 border-l-red-500">
            <p className="text-gray-600 text-sm">Critical Risk</p>
            <p className="text-2xl font-bold text-red-600 mt-1">{criticalCount}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-4 border-l-4 border-l-orange-500">
            <p className="text-gray-600 text-sm">High Risk</p>
            <p className="text-2xl font-bold text-orange-600 mt-1">{highCount}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-sm">Avg Risk Probability</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">
              {predictions.length > 0
                ? (
                    (predictions.reduce((sum, p) => sum + p.riskProbability, 0) /
                      predictions.length) *
                    100
                  ).toFixed(0)
                : 0}
              %
            </p>
          </div>
        </div>

        {/* Predictions Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          {predictions.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-gray-600">No predictions available</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-100 border-b border-gray-300">
                    <th className="px-6 py-3 text-left">Claim ID</th>
                    <th className="px-6 py-3 text-left">Risk Level</th>
                    <th className="px-6 py-3 text-right">Risk Probability</th>
                    <th className="px-6 py-3 text-left">Priority</th>
                    <th className="px-6 py-3 text-left">Assigned To</th>
                    <th className="px-6 py-3 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {predictions.map((prediction) => (
                    <tr key={prediction.id} className="border-b border-gray-200 hover:bg-gray-50">
                      <td className="px-6 py-4 font-semibold text-gray-900">
                        {prediction.claimId}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${riskLevelColors[prediction.riskLevel]}`}
                        >
                          {prediction.riskLevel}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right font-semibold">
                        {(prediction.riskProbability * 100).toFixed(1)}%
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm font-medium">{prediction.queuePriority}</span>
                      </td>
                      <td className="px-6 py-4">{prediction.assignedUserId || '—'}</td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => router.push(`/claims/${prediction.claimId}`)}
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

export default DenialPredictionQueuePage;
