import { renderHook, act } from '@testing-library/react';
import { useAuthStore } from '../auth';
import * as apiClientModule from '@/lib/api-client';
import { mockDataFactories } from '@/__tests__/setup';

jest.mock('@/lib/api-client');

const mockApiClient = apiClientModule.apiClient as jest.Mocked<
  typeof apiClientModule.apiClient
>;

describe('Auth Store', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset store state
    const store = useAuthStore.getState();
    store.logout();
  });

  describe('Initial state', () => {
    it('initializes with correct default values', () => {
      const { result } = renderHook(() => useAuthStore());

      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
    });
  });

  describe('login', () => {
    it('successfully logs in user', async () => {
      const mockUser = mockDataFactories.createMockUser();
      const mockTokens = {
        accessToken: 'access-token',
        refreshToken: 'refresh-token',
        expiresIn: 3600,
      };

      mockApiClient.post.mockResolvedValueOnce({
        success: true,
        data: mockTokens,
      });
      mockApiClient.get.mockResolvedValueOnce({
        success: true,
        data: mockUser,
      });

      const { result } = renderHook(() => useAuthStore());

      await act(async () => {
        await result.current.login('test@example.com', 'password');
      });

      expect(result.current.user).toEqual(mockUser);
      expect(result.current.isAuthenticated).toBe(true);
      expect(result.current.isLoading).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it('handles login error', async () => {
      mockApiClient.post.mockRejectedValueOnce(
        new Error('Invalid credentials')
      );

      const { result } = renderHook(() => useAuthStore());

      await act(async () => {
        try {
          await result.current.login('test@example.com', 'wrong-password');
        } catch (error) {
          // Expected to throw
        }
      });

      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.user).toBeNull();
      expect(result.current.error).toBeTruthy();
    });

    it('sets loading state during login', async () => {
      mockApiClient.post.mockImplementation(
        () =>
          new Promise((resolve) =>
            setTimeout(
              () =>
                resolve({
                  success: true,
                  data: {
                    accessToken: 'token',
                    refreshToken: 'refresh',
                    expiresIn: 3600,
                  },
                }),
              100
            )
          )
      );
      mockApiClient.get.mockResolvedValueOnce({
        success: true,
        data: mockDataFactories.createMockUser(),
      });

      const { result } = renderHook(() => useAuthStore());

      expect(result.current.isLoading).toBe(false);

      act(() => {
        result.current.login('test@example.com', 'password');
      });

      expect(result.current.isLoading).toBe(true);
    });

    it('calls setTokens on successful login', async () => {
      const mockTokens = {
        accessToken: 'access',
        refreshToken: 'refresh',
        expiresIn: 3600,
      };

      mockApiClient.post.mockResolvedValueOnce({
        success: true,
        data: mockTokens,
      });
      mockApiClient.get.mockResolvedValueOnce({
        success: true,
        data: mockDataFactories.createMockUser(),
      });

      const { result } = renderHook(() => useAuthStore());

      await act(async () => {
        await result.current.login('test@example.com', 'password');
      });

      expect(mockApiClient.setTokens).toHaveBeenCalledWith(mockTokens);
    });
  });

  describe('logout', () => {
    it('clears user and auth state', async () => {
      const mockUser = mockDataFactories.createMockUser();

      const { result } = renderHook(() => useAuthStore());

      act(() => {
        result.current.setUser(mockUser);
      });

      expect(result.current.isAuthenticated).toBe(true);

      act(() => {
        result.current.logout();
      });

      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it('clears tokens on logout', () => {
      const { result } = renderHook(() => useAuthStore());

      act(() => {
        result.current.logout();
      });

      expect(mockApiClient.clearTokens).toHaveBeenCalled();
    });
  });

  describe('setUser', () => {
    it('sets user and marks as authenticated', () => {
      const mockUser = mockDataFactories.createMockUser();
      const { result } = renderHook(() => useAuthStore());

      act(() => {
        result.current.setUser(mockUser);
      });

      expect(result.current.user).toEqual(mockUser);
      expect(result.current.isAuthenticated).toBe(true);
    });

    it('clears user when set to null', () => {
      const mockUser = mockDataFactories.createMockUser();
      const { result } = renderHook(() => useAuthStore());

      act(() => {
        result.current.setUser(mockUser);
      });

      expect(result.current.isAuthenticated).toBe(true);

      act(() => {
        result.current.setUser(null);
      });

      expect(result.current.user).toBeNull();
      expect(result.current.isAuthenticated).toBe(false);
    });
  });

  describe('clearError', () => {
    it('clears error message', () => {
      const { result } = renderHook(() => useAuthStore());

      // Simulate error state
      useAuthStore.setState({ error: 'Test error' });

      expect(result.current.error).toBe('Test error');

      act(() => {
        result.current.clearError();
      });

      expect(result.current.error).toBeNull();
    });
  });

  describe('Error handling', () => {
    it('stores error message on failed login', async () => {
      mockApiClient.post.mockRejectedValueOnce(
        new Error('Network error')
      );

      const { result } = renderHook(() => useAuthStore());

      await act(async () => {
        try {
          await result.current.login('test@example.com', 'password');
        } catch {
          // Expected
        }
      });

      expect(result.current.error).toContain('Network error');
    });
  });
});
