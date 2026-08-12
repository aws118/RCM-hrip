import React from 'react';
import { screen, fireEvent, waitFor } from '@testing-library/react';
import { useRouter } from 'next/router';
import LoginPage from '../login';
import { renderWithProviders } from '@/__tests__/setup';
import * as authStoreModule from '@/stores/auth';
import * as apiClientModule from '@/lib/api-client';

jest.mock('next/router');
jest.mock('@/stores/auth');
jest.mock('@/lib/api-client');

const mockRouter = useRouter as jest.MockedFunction<typeof useRouter>;
const mockApiClient = apiClientModule.apiClient as jest.Mocked<
  typeof apiClientModule.apiClient
>;

describe('Login Page', () => {
  let mockUseAuthStore: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();

    mockRouter.mockReturnValue({
      push: jest.fn(),
      pathname: '/login',
      query: {},
      asPath: '/login',
    } as any);

    mockUseAuthStore = jest.spyOn(authStoreModule, 'useAuthStore');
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
  });

  it('renders login form', () => {
    renderWithProviders(<LoginPage />);

    expect(screen.getByText('HRIP')).toBeInTheDocument();
    expect(
      screen.getByText('Healthcare Revenue Intelligence Platform')
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /login/i })).toBeInTheDocument();
  });

  it('displays demo credentials hint', () => {
    renderWithProviders(<LoginPage />);

    expect(screen.getByText(/admin@example.com/)).toBeInTheDocument();
    expect(screen.getByText(/password/)).toBeInTheDocument();
  });

  it('handles form submission', async () => {
    const mockLogin = jest.fn();
    mockUseAuthStore.mockReturnValue({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
      login: mockLogin,
      logout: jest.fn(),
      setUser: jest.fn(),
      clearError: jest.fn(),
    });

    renderWithProviders(<LoginPage />);

    const emailInput = screen.getByLabelText('Email') as HTMLInputElement;
    const passwordInput = screen.getByLabelText('Password') as HTMLInputElement;
    const submitButton = screen.getByRole('button', { name: /login/i });

    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'password' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('test@example.com', 'password');
    });
  });

  it('prevents submission with empty fields', async () => {
    const mockLogin = jest.fn();
    mockUseAuthStore.mockReturnValue({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
      login: mockLogin,
      logout: jest.fn(),
      setUser: jest.fn(),
      clearError: jest.fn(),
    });

    renderWithProviders(<LoginPage />);

    const submitButton = screen.getByRole('button', { name: /login/i });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockLogin).not.toHaveBeenCalled();
      expect(screen.getByText('Email and password are required')).toBeInTheDocument();
    });
  });

  it('shows error message', () => {
    mockUseAuthStore.mockReturnValue({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: 'Invalid credentials',
      login: jest.fn(),
      logout: jest.fn(),
      setUser: jest.fn(),
      clearError: jest.fn(),
    });

    renderWithProviders(<LoginPage />);

    expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
  });

  it('shows loading state during login', () => {
    mockUseAuthStore.mockReturnValue({
      user: null,
      isAuthenticated: false,
      isLoading: true,
      error: null,
      login: jest.fn(),
      logout: jest.fn(),
      setUser: jest.fn(),
      clearError: jest.fn(),
    });

    renderWithProviders(<LoginPage />);

    const button = screen.getByRole('button', { name: /logging in/i });
    expect(button).toBeDisabled();
    expect(button).toHaveTextContent('...');
  });

  it('disables inputs during loading', () => {
    mockUseAuthStore.mockReturnValue({
      user: null,
      isAuthenticated: false,
      isLoading: true,
      error: null,
      login: jest.fn(),
      logout: jest.fn(),
      setUser: jest.fn(),
      clearError: jest.fn(),
    });

    renderWithProviders(<LoginPage />);

    const emailInput = screen.getByLabelText('Email') as HTMLInputElement;
    const passwordInput = screen.getByLabelText('Password') as HTMLInputElement;

    expect(emailInput).toBeDisabled();
    expect(passwordInput).toBeDisabled();
  });

  it('clears error on new input', async () => {
    const mockClearError = jest.fn();
    mockUseAuthStore.mockReturnValue({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: 'Previous error',
      login: jest.fn(),
      logout: jest.fn(),
      setUser: jest.fn(),
      clearError: mockClearError,
    });

    renderWithProviders(<LoginPage />);

    // Error is displayed
    expect(screen.getByText('Previous error')).toBeInTheDocument();

    // User attempts new login
    const emailInput = screen.getByLabelText('Email') as HTMLInputElement;
    fireEvent.change(emailInput, { target: { value: 'new@example.com' } });

    await waitFor(() => {
      expect(mockClearError).toHaveBeenCalled();
    });
  });

  it('redirects to dashboard on successful login', async () => {
    const mockPush = jest.fn();
    mockRouter.mockReturnValue({
      push: mockPush,
      pathname: '/login',
      query: {},
      asPath: '/login',
    } as any);

    const mockLogin = jest.fn().mockResolvedValue(undefined);
    mockUseAuthStore.mockReturnValue({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
      login: mockLogin,
      logout: jest.fn(),
      setUser: jest.fn(),
      clearError: jest.fn(),
    });

    renderWithProviders(<LoginPage />);

    const emailInput = screen.getByLabelText('Email') as HTMLInputElement;
    const passwordInput = screen.getByLabelText('Password') as HTMLInputElement;
    const submitButton = screen.getByRole('button', { name: /login/i });

    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'password' } });
    fireEvent.click(submitButton);

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/dashboard');
    });
  });
});
