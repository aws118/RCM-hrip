import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/auth';
import { MainLayout, Button, LoadingSpinner, Alert } from '@/components';
import { apiClient } from '@/lib/api-client';
import { Claim } from '@/types';

const ClaimsPage: React.FC = () => {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const { data, isLoading, error } = useQuery({
    queryKey: ['claims', statusFilter, search],
    queryFn: async () => {
      const response = await apiClient.get<{ claims: Claim[] }>('/claims');
      return response.data?.claims || [];
    },
    enabled: isAuthenticated,
  });

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  if (!isAuthenticated || !user) {
    return <LoadingSpinner message="Loading..." />;
  }

  if (isLoading) {
    return (
      <MainLayout>
        <LoadingSpinner message="Loading claims..." />
      </MainLayout>
    );
  }

  const filteredClaims = (data || []).filter((claim) => {
    const matchesSearch =
      claim.claimNumber.toLowerCase().includes(search.toLowerCase()) ||
      claim.patientId.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || claim.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-gray-900">Claims</h1>
            <p className="text-gray-600 mt-2">Manage and review healthcare claims</p>
          </div>
          <Button variant="primary" onClick={() => router.push('/claims/import')}>
            Import Claims
          </Button>
        </div>

        {/* Error Alert */}
        {error && <Alert type="error" message="Failed to load claims" />}

        {/* Filters */}
        <div className="bg-white rounded-lg shadow p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Search</label>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Claim # or Patient ID"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Statuses</option>
                <option value="draft">Draft</option>
                <option value="submitted">Submitted</option>
                <option value="paid">Paid</option>
                <option value="denied">Denied</option>
                <option value="appealed">Appealed</option>
              </select>
            </div>
            <div className="flex items-end">
              <Button
                variant="secondary"
                className="w-full"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('all');
                }}
              >
                Clear Filters
              </Button>
            </div>
          </div>
        </div>

        {/* Claims Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          {filteredClaims.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-gray-600">No claims found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-100 border-b border-gray-300">
                    <th className="px-6 py-3 text-left">Claim #</th>
                    <th className="px-6 py-3 text-left">Patient ID</th>
                    <th className="px-6 py-3 text-left">Provider</th>
                    <th className="px-6 py-3 text-right">Billed Amount</th>
                    <th className="px-6 py-3 text-right">Paid Amount</th>
                    <th className="px-6 py-3 text-left">Status</th>
                    <th className="px-6 py-3 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredClaims.map((claim) => (
                    <tr key={claim.id} className="border-b border-gray-200 hover:bg-gray-50">
                      <td className="px-6 py-4 font-semibold text-gray-900">{claim.claimNumber}</td>
                      <td className="px-6 py-4">{claim.patientId}</td>
                      <td className="px-6 py-4">{claim.providerId}</td>
                      <td className="px-6 py-4 text-right">${claim.billedAmount.toFixed(2)}</td>
                      <td className="px-6 py-4 text-right">${claim.paidAmount.toFixed(2)}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${
                            claim.status === 'paid'
                              ? 'bg-green-100 text-green-800'
                              : claim.status === 'denied'
                                ? 'bg-red-100 text-red-800'
                                : claim.status === 'appealed'
                                  ? 'bg-yellow-100 text-yellow-800'
                                  : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {claim.status.charAt(0).toUpperCase() + claim.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => router.push(`/claims/${claim.id}`)}
                          className="text-blue-600 hover:text-blue-800 font-medium"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-sm">Total Claims</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{filteredClaims.length}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-sm">Paid Claims</p>
            <p className="text-2xl font-bold text-green-600 mt-1">
              {filteredClaims.filter((c) => c.status === 'paid').length}
            </p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-sm">Denied Claims</p>
            <p className="text-2xl font-bold text-red-600 mt-1">
              {filteredClaims.filter((c) => c.status === 'denied').length}
            </p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-sm">Total Billed</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">
              ${filteredClaims.reduce((sum, c) => sum + c.billedAmount, 0).toFixed(0)}
            </p>
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

export default ClaimsPage;
