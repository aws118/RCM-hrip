import React from 'react';
import { screen, waitFor } from '@testing-library/react';
import { useRouter } from 'next/router';
import DashboardPage from '../dashboard';
import { renderWithProviders, mockDataFactories } from '@/__tests__/setup';
import * as authStoreModule from '@/stores/auth';
import * as dashboardStoreModule from '@/stores/dashboard';

jest.mock('next/router');
jest.mock('@/stores/auth');
jest.mock('@/stores/dashboard');

const mockRouter = useRouter as jest.MockedFunction<typeof useRouter>;

describe('Dashboard Page', () => {
  let mockUseAuthStore: jest.SpyInstance;
  let mockUseDashboardStore: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();

    mockRouter.mockReturnValue({
      push: jest.fn(),
      pathname: '/dashboard',
      query: {},
      asPath: '/dashboard',
    } as any);

    const mockUser = mockDataFactories.createMockUser();
    mockUseAuthStore = jest.spyOn(authStoreModule, 'useAuthStore');
    mockUseAuthStore.mockReturnValue({
      user: mockUser,
      isAuthenticated: true,
      isLoading: false,
      error: null,
      login: jest.fn(),
      logout: jest.fn(),
      setUser: jest.fn(),
      clearError: jest.fn(),
    });

    mockUseDashboardStore = jest.spyOn(dashboardStoreModule, 'useDashboardStore');
    mockUseDashboardStore.mockReturnValue({
      metrics: null,
      insights: [],
      forecast: null,
      health: null,
      isLoading: false,
      error: null,
      fetchMetrics: jest.fn(),
      fetchInsights: jest.fn(),
      fetchForecast: jest.fn(),
      fetchHealth: jest.fn(),
      clearError: jest.fn(),
    });
  });

  it('redirects to login if not authenticated', () => {
    const mockPush = jest.fn();
    mockRouter.mockReturnValue({
      push: mockPush,
      pathname: '/dashboard',
      query: {},
      asPath: '/dashboard',
    } as any);

    mockUseAuthStore.mockReturnValue({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
      login: jest.fn(),
      logout: jest.fn(),
      setUser: jest.fn(),
      clearError: jest.fn(),
    });

    renderWithProviders(<DashboardPage />);

    expect(mockPush).toHaveBeenCalledWith('/login');
  });

  it('renders dashboard title and subtitle', async () => {
    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Dashboard')).toBeInTheDocument();
      expect(
        screen.getByText('Real-time healthcare revenue intelligence')
      ).toBeInTheDocument();
    });
  });

  it('fetches metrics on mount', async () => {
    const mockFetchMetrics = jest.fn();
    const mockUser = mockDataFactories.createMockUser();

    mockUseDashboardStore.mockReturnValue({
      metrics: null,
      insights: [],
      forecast: null,
      health: null,
      isLoading: false,
      error: null,
      fetchMetrics: mockFetchMetrics,
      fetchInsights: jest.fn(),
      fetchForecast: jest.fn(),
      fetchHealth: jest.fn(),
      clearError: jest.fn(),
    });

    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(mockFetchMetrics).toHaveBeenCalledWith(mockUser.tenantId);
    });
  });

  it('displays health status card', async () => {
    const mockHealth = {
      status: 'HEALTHY' as const,
      score: 85,
      issues: [],
    };

    mockUseDashboardStore.mockReturnValue({
      metrics: null,
      insights: [],
      forecast: null,
      health: mockHealth,
      isLoading: false,
      error: null,
      fetchMetrics: jest.fn(),
      fetchInsights: jest.fn(),
      fetchForecast: jest.fn(),
      fetchHealth: jest.fn(),
      clearError: jest.fn(),
    });

    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('System Health')).toBeInTheDocument();
      expect(screen.getByText('85/100')).toBeInTheDocument();
      expect(screen.getByText('HEALTHY')).toBeInTheDocument();
    });
  });

  it('displays error alert when error occurs', async () => {
    mockUseDashboardStore.mockReturnValue({
      metrics: null,
      insights: [],
      forecast: null,
      health: null,
      isLoading: false,
      error: 'Failed to fetch metrics',
      fetchMetrics: jest.fn(),
      fetchInsights: jest.fn(),
      fetchForecast: jest.fn(),
      fetchHealth: jest.fn(),
      clearError: jest.fn(),
    });

    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Failed to fetch metrics')).toBeInTheDocument();
    });
  });

  it('displays all metric sections when data is available', async () => {
    const mockMetrics = mockDataFactories.createMockMetrics();

    mockUseDashboardStore.mockReturnValue({
      metrics: mockMetrics,
      insights: [],
      forecast: null,
      health: null,
      isLoading: false,
      error: null,
      fetchMetrics: jest.fn(),
      fetchInsights: jest.fn(),
      fetchForecast: jest.fn(),
      fetchHealth: jest.fn(),
      clearError: jest.fn(),
    });

    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Claims Pipeline')).toBeInTheDocument();
      expect(screen.getByText('Financial Performance')).toBeInTheDocument();
      expect(screen.getByText('Denial Intelligence')).toBeInTheDocument();
      expect(screen.getByText('Revenue Leakage')).toBeInTheDocument();
      expect(screen.getByText('Workbench Performance')).toBeInTheDocument();
    });
  });

  it('displays claim metrics correctly', async () => {
    const mockMetrics = mockDataFactories.createMockMetrics();

    mockUseDashboardStore.mockReturnValue({
      metrics: mockMetrics,
      insights: [],
      forecast: null,
      health: null,
      isLoading: false,
      error: null,
      fetchMetrics: jest.fn(),
      fetchInsights: jest.fn(),
      fetchForecast: jest.fn(),
      fetchHealth: jest.fn(),
      clearError: jest.fn(),
    });

    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Total Claims')).toBeInTheDocument();
      expect(screen.getByText('342')).toBeInTheDocument();
    });
  });

  it('displays financial metrics correctly', async () => {
    const mockMetrics = mockDataFactories.createMockMetrics();

    mockUseDashboardStore.mockReturnValue({
      metrics: mockMetrics,
      insights: [],
      forecast: null,
      health: null,
      isLoading: false,
      error: null,
      fetchMetrics: jest.fn(),
      fetchInsights: jest.fn(),
      fetchForecast: jest.fn(),
      fetchHealth: jest.fn(),
      clearError: jest.fn(),
    });

    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Total Billed')).toBeInTheDocument();
      expect(screen.getByText('Total Paid')).toBeInTheDocument();
    });
  });

  it('displays recent insights when available', async () => {
    const mockInsight = mockDataFactories.createMockInsight({
      title: 'Elevated Denial Rate Detected',
      description: 'Denial rate is above threshold',
    });

    mockUseDashboardStore.mockReturnValue({
      metrics: null,
      insights: [mockInsight],
      forecast: null,
      health: null,
      isLoading: false,
      error: null,
      fetchMetrics: jest.fn(),
      fetchInsights: jest.fn(),
      fetchForecast: jest.fn(),
      fetchHealth: jest.fn(),
      clearError: jest.fn(),
    });

    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('Recent Insights')).toBeInTheDocument();
      expect(screen.getByText('Elevated Denial Rate Detected')).toBeInTheDocument();
    });
  });

  it('shows loading spinner while fetching data', () => {
    mockUseDashboardStore.mockReturnValue({
      metrics: null,
      insights: [],
      forecast: null,
      health: null,
      isLoading: true,
      error: null,
      fetchMetrics: jest.fn(),
      fetchInsights: jest.fn(),
      fetchForecast: jest.fn(),
      fetchHealth: jest.fn(),
      clearError: jest.fn(),
    });

    renderWithProviders(<DashboardPage />);

    // Loading spinner should be displayed
    expect(screen.getByText(/Loading dashboard/i)).toBeInTheDocument();
  });

  it('displays health issues when status is not HEALTHY', async () => {
    const mockHealth = {
      status: 'WARNING' as const,
      score: 65,
      issues: ['SLA breaches: 2', 'Queue backlog: 23 items'],
    };

    mockUseDashboardStore.mockReturnValue({
      metrics: null,
      insights: [],
      forecast: null,
      health: mockHealth,
      isLoading: false,
      error: null,
      fetchMetrics: jest.fn(),
      fetchInsights: jest.fn(),
      fetchForecast: jest.fn(),
      fetchHealth: jest.fn(),
      clearError: jest.fn(),
    });

    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('SLA breaches: 2')).toBeInTheDocument();
      expect(screen.getByText('Queue backlog: 23 items')).toBeInTheDocument();
    });
  });

  it('limits insights display to 5 items', async () => {
    const mockInsights = Array.from({ length: 10 }, (_, i) =>
      mockDataFactories.createMockInsight({
        id: `insight-${i}`,
      })
    );

    mockUseDashboardStore.mockReturnValue({
      metrics: null,
      insights: mockInsights,
      forecast: null,
      health: null,
      isLoading: false,
      error: null,
      fetchMetrics: jest.fn(),
      fetchInsights: jest.fn(),
      fetchForecast: jest.fn(),
      fetchHealth: jest.fn(),
      clearError: jest.fn(),
    });

    renderWithProviders(<DashboardPage />);

    await waitFor(() => {
      const insightDivs = screen.getAllByText(/NEW/);
      // Should show only 5 insights
      expect(insightDivs.length).toBeLessThanOrEqual(5);
    });
  });
});
