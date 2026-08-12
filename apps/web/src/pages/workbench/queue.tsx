import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/auth';
import { MainLayout, Button, LoadingSpinner, Alert } from '@/components';
import { apiClient } from '@/lib/api-client';
import { ClaimQueue } from '@/types';

const WorkbenchQueuePage: React.FC = () => {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();
  const [priorityFilter, setPriorityFilter] = useState<string>('all');

  const { data: queueData, isLoading, error } = useQuery({
    queryKey: ['workbench-queue', priorityFilter],
    queryFn: async () => {
      const response = await apiClient.get<{ queue: ClaimQueue[] }>('/workbench/queue');
      return response.data?.queue || [];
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
        <LoadingSpinner message="Loading workbench queue..." />
      </MainLayout>
    );
  }

  const filteredQueue = (queueData || []).filter((item) => {
    if (priorityFilter === 'all') return true;
    return item.priority === priorityFilter.toUpperCase();
  });

  const priorityColors: Record<string, string> = {
    URGENT: 'bg-red-100 text-red-800',
    HIGH: 'bg-yellow-100 text-yellow-800',
    NORMAL: 'bg-blue-100 text-blue-800',
    LOW: 'bg-gray-100 text-gray-800',
  };

  const statusColors: Record<string, string> = {
    PENDING: 'bg-gray-100 text-gray-800',
    ASSIGNED: 'bg-blue-100 text-blue-800',
    IN_PROGRESS: 'bg-yellow-100 text-yellow-800',
    HOLD: 'bg-orange-100 text-orange-800',
    COMPLETED: 'bg-green-100 text-green-800',
    ESCALATED: 'bg-red-100 text-red-800',
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-gray-900">Work Queue</h1>
            <p className="text-gray-600 mt-2">Manage claims in your workbench queue</p>
          </div>
          <Button variant="primary">Assign to Me</Button>
        </div>

        {/* Error Alert */}
        {error && <Alert type="error" message="Failed to load work queue" />}

        {/* Filters */}
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-end gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Priorities</option>
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="normal">Normal</option>
                <option value="low">Low</option>
              </select>
            </div>
            <Button
              variant="secondary"
              onClick={() => {
                setPriorityFilter('all');
              }}
            >
              Clear
            </Button>
          </div>
        </div>

        {/* Queue Summary */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-sm">Total Items</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{filteredQueue.length}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-sm">Urgent</p>
            <p className="text-2xl font-bold text-red-600 mt-1">
              {filteredQueue.filter((q) => q.priority === 'URGENT').length}
            </p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-sm">In Progress</p>
            <p className="text-2xl font-bold text-yellow-600 mt-1">
              {filteredQueue.filter((q) => q.status === 'IN_PROGRESS').length}
            </p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <p className="text-gray-600 text-sm">SLA Breaches</p>
            <p className="text-2xl font-bold text-red-600 mt-1">
              {filteredQueue.filter((q) => new Date(q.dueDate) < new Date()).length}
            </p>
          </div>
        </div>

        {/* Queue Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          {filteredQueue.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-gray-600">No items in queue</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-100 border-b border-gray-300">
                    <th className="px-6 py-3 text-left">Claim ID</th>
                    <th className="px-6 py-3 text-left">Status</th>
                    <th className="px-6 py-3 text-left">Priority</th>
                    <th className="px-6 py-3 text-left">Assigned To</th>
                    <th className="px-6 py-3 text-left">Due Date</th>
                    <th className="px-6 py-3 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredQueue.map((item) => (
                    <tr key={item.id} className="border-b border-gray-200 hover:bg-gray-50">
                      <td className="px-6 py-4 font-semibold text-gray-900">{item.claimId}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${statusColors[item.status]}`}>
                          {item.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${priorityColors[item.priority]}`}>
                          {item.priority}
                        </span>
                      </td>
                      <td className="px-6 py-4">{item.assignedUserId || '—'}</td>
                      <td className="px-6 py-4">
                        <span className={new Date(item.dueDate) < new Date() ? 'text-red-600 font-semibold' : ''}>
                          {new Date(item.dueDate).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => router.push(`/claims/${item.claimId}`)}
                          className="text-blue-600 hover:text-blue-800 font-medium"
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

export default WorkbenchQueuePage;
