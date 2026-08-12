import { create } from 'zustand';
import { User, AuthTokens } from '@/types';
import { apiClient } from '@/lib/api-client';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  setUser: (user: User | null) => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  error: null,

  login: async (email: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await apiClient.post<AuthTokens>('/auth/login', {
        email,
        password,
      });

      if (response.success && response.data) {
        apiClient.setTokens(response.data);
        const userResponse = await apiClient.get<User>('/users/me');
        if (userResponse.success && userResponse.data) {
          set({
            user: userResponse.data,
            isAuthenticated: true,
            isLoading: false,
          });
        }
      }
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : 'Login failed',
        isLoading: false,
      });
      throw error;
    }
  },

  logout: () => {
    apiClient.clearTokens();
    set({
      user: null,
      isAuthenticated: false,
      error: null,
    });
  },

  setUser: (user: User | null) => {
    set({
      user,
      isAuthenticated: user !== null,
    });
  },

  clearError: () => {
    set({ error: null });
  },
}));
