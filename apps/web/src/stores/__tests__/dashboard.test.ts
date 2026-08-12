import { renderHook, act } from '@testing-library/react';
import { useDashboardStore } from '../dashboard';
import * as apiClientModule from '@/lib/api-client';
import { mockDataFactories, mockApiResponses } from '@/__tests__/setup';

jest.mock('@/lib/api-client');

const mockApiClient = apiClientModule.apiClient as jest.Mocked<
  typeof apiClientModule.apiClient
>;

describe('Dashboard Store', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Initial state', () => {
    it('initializes with correct default values', () => {
      const { result } = renderHook(() => useDashboardStore());

      expect(result.current.metrics).toBeNull();
      expect(result.current.insights).toEqual([]);
      expect(result.current.forecast).toBeNull();
      expect(result.current.health).toBeNull();
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
    });
  });

  describe('fetchMetrics', () => {
    it('successfully fetches metrics', async () => {
      const mockMetrics = mockDataFactories.createMockMetrics();
      mockApiClient.get.mockResolvedValueOnce({
        success: true,
        data: mockMetrics,
      });

      const { result } = renderHook(() => useDashboardStore());

      await act(async () => {
        await result.current.fetchMetrics('tenant-123');
      });

      expect(result.current.metrics).toEqual(mockMetrics);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it('sets loading state while fetching metrics', async () => {
      mockApiClient.get.mockImplementation(
        () =>
          new Promise((resolve) =>
            setTimeout(
              () =>
                resolve({
                  success: true,
                  data: mockDataFactories.createMockMetrics(),
                }),
              100
            )
          )
      );

      const { result } = renderHook(() => useDashboardStore());

      expect(result.current.isLoading).toBe(false);

      act(() => {
        result.current.fetchMetrics('tenant-123');
      });

      expect(result.current.isLoading).toBe(true);
    });

    it('handles fetch error', async () => {
      mockApiClient.get.mockRejectedValueOnce(new Error('Network error'));

      const { result } = renderHook(() => useDashboardStore());

      await act(async () => {
        await result.current.fetchMetrics('tenant-123');
      });

      expect(result.current.metrics).toBeNull();
      expect(result.current.error).toBeTruthy();
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('fetchInsights', () => {
    it('successfully fetches insights', async () => {
      const mockInsights = [
        mockDataFactories.createMockInsight(),
        mockDataFactories.createMockInsight({ insightType: 'ANOMALY' }),
      ];

      mockApiClient.get.mockResolvedValueOnce({
        success: true,
        data: { insights: mockInsights },
      });

      const { result } = renderHook(() => useDashboardStore());

      await act(async () => {
        await result.current.fetchInsights('tenant-123');
      });

      expect(result.current.insights).toEqual(mockInsights);
      expect(result.current.isLoading).toBe(false);
    });

    it('handles empty insights array', async () => {
      mockApiClient.get.mockResolvedValueOnce({
        success: true,
        data: { insights: [] },
      });

      const { result } = renderHook(() => useDashboardStore());

      await act(async () => {
        await result.current.fetchInsights('tenant-123');
      });

      expect(result.current.insights).toEqual([]);
    });

    it('handles fetch error for insights', async () => {
      mockApiClient.get.mockRejectedValueOnce(new Error('API error'));

      const { result } = renderHook(() => useDashboardStore());

      await act(async () => {
        await result.current.fetchInsights('tenant-123');
      });

      expect(result.current.insights).toEqual([]);
      expect(result.current.error).toBeTruthy();
    });
  });

  describe('fetchForecast', () => {
    it('successfully fetches forecast', async () => {
      const mockForecast = {
        metric: 'denial_rate',
        current: 6.5,
        projected30Days: 6.8,
        projected90Days: 7.5,
        trend: 'DECLINING' as const,
        confidence: 0.65,
        basis: 'Based on 90 days of historical data',
      };

      mockApiClient.get.mockResolvedValueOnce({
        success: true,
        data: { forecast: mockForecast },
      });

      const { result } = renderHook(() => useDashboardStore());

      await act(async () => {
        await result.current.fetchForecast('tenant-123', 'denial_rate');
      });

      expect(result.current.forecast).toEqual(mockForecast);
      expect(result.current.isLoading).toBe(false);
    });

    it('calls correct endpoint with metric', async () => {
      mockApiClient.get.mockResolvedValueOnce({
        success: true,
        data: { forecast: {} },
      });

      const { result } = renderHook(() => useDashboardStore());

      await act(async () => {
        await result.current.fetchForecast('tenant-123', 'recovery_rate');
      });

      expect(mockApiClient.get).toHaveBeenCalledWith(
        expect.stringContaining('recovery_rate')
      );
    });
  });

  describe('fetchHealth', () => {
    it('successfully fetches health status', async () => {
      const mockHealth = {
        status: 'HEALTHY' as const,
        score: 85,
        issues: [],
      };

      mockApiClient.get.mockResolvedValueOnce({
        success: true,
        data: { health: mockHealth },
      });

      const { result } = renderHook(() => useDashboardStore());

      await act(async () => {
        await result.current.fetchHealth('tenant-123');
      });

      expect(result.current.health).toEqual(mockHealth);
    });

    it('handles health check with issues', async () => {
      const mockHealth = {
        status: 'WARNING' as const,
        score: 65,
        issues: ['SLA breaches: 2', 'Queue backlog: 23 items'],
      };

      mockApiClient.get.mockResolvedValueOnce({
        success: true,
        data: { health: mockHealth },
      });

      const { result } = renderHook(() => useDashboardStore());

      await act(async () => {
        await result.current.fetchHealth('tenant-123');
      });

      expect(result.current.health?.issues.length).toBe(2);
    });
  });

  describe('clearError', () => {
    it('clears error message', () => {
      const { result } = renderHook(() => useDashboardStore());

      useDashboardStore.setState({ error: 'Test error' });

      expect(result.current.error).toBe('Test error');

      act(() => {
        result.current.clearError();
      });

      expect(result.current.error).toBeNull();
    });
  });

  describe('Multiple data fetches', () => {
    it('fetches all dashboard data', async () => {
      const mockMetrics = mockDataFactories.createMockMetrics();
      const mockInsights = [mockDataFactories.createMockInsight()];
      const mockForecast = {
        metric: 'denial_rate',
        current: 6.5,
        projected30Days: 6.8,
        projected90Days: 7.5,
        trend: 'DECLINING' as const,
        confidence: 0.65,
        basis: 'Test',
      };
      const mockHealth = { status: 'HEALTHY' as const, score: 85, issues: [] };

      mockApiClient.get
        .mockResolvedValueOnce({ success: true, data: mockMetrics })
        .mockResolvedValueOnce({ success: true, data: { insights: mockInsights } })
        .mockResolvedValueOnce({ success: true, data: { forecast: mockForecast } })
        .mockResolvedValueOnce({ success: true, data: { health: mockHealth } });

      const { result } = renderHook(() => useDashboardStore());

      await act(async () => {
        await result.current.fetchMetrics('tenant-123');
        await result.current.fetchInsights('tenant-123');
        await result.current.fetchForecast('tenant-123', 'denial_rate');
        await result.current.fetchHealth('tenant-123');
      });

      expect(result.current.metrics).toEqual(mockMetrics);
      expect(result.current.insights).toEqual(mockInsights);
      expect(result.current.forecast).toEqual(mockForecast);
      expect(result.current.health).toEqual(mockHealth);
    });
  });
});
