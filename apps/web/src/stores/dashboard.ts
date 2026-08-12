import { create } from 'zustand';
import { DashboardMetrics, Insight, Forecast, HealthStatus } from '@/types';
import { apiClient } from '@/lib/api-client';

interface DashboardState {
  metrics: DashboardMetrics | null;
  insights: Insight[];
  forecast: Forecast | null;
  health: HealthStatus | null;
  isLoading: boolean;
  error: string | null;
  fetchMetrics: (tenantId: string) => Promise<void>;
  fetchInsights: (tenantId: string) => Promise<void>;
  fetchForecast: (tenantId: string, metric: string) => Promise<void>;
  fetchHealth: (tenantId: string) => Promise<void>;
  clearError: () => void;
}

export const useDashboardStore = create<DashboardState>((set) => ({
  metrics: null,
  insights: [],
  forecast: null,
  health: null,
  isLoading: false,
  error: null,

  fetchMetrics: async (tenantId: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await apiClient.get<DashboardMetrics>('/intelligence/dashboard-metrics');
      if (response.success && response.data) {
        set({ metrics: response.data, isLoading: false });
      }
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to fetch metrics',
        isLoading: false,
      });
    }
  },

  fetchInsights: async (tenantId: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await apiClient.get<{ insights: Insight[] }>(
        '/intelligence/insights'
      );
      if (response.success && response.data) {
        set({ insights: response.data.insights, isLoading: false });
      }
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to fetch insights',
        isLoading: false,
      });
    }
  },

  fetchForecast: async (tenantId: string, metric: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await apiClient.get<{ forecast: Forecast }>(
        `/intelligence/forecast/${metric}`
      );
      if (response.success && response.data) {
        set({ forecast: response.data.forecast, isLoading: false });
      }
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to fetch forecast',
        isLoading: false,
      });
    }
  },

  fetchHealth: async (tenantId: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await apiClient.get<{ health: HealthStatus }>(
        '/intelligence/health-check'
      );
      if (response.success && response.data) {
        set({ health: response.data.health, isLoading: false });
      }
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Failed to fetch health status',
        isLoading: false,
      });
    }
  },

  clearError: () => {
    set({ error: null });
  },
}));
