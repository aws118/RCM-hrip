import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Alert } from '../Alert';

describe('Alert Component', () => {
  it('renders success alert', () => {
    render(<Alert type="success" message="Success message" />);
    expect(screen.getByText('Success message')).toBeInTheDocument();
    const container = screen.getByText('Success message').closest('div');
    expect(container).toHaveClass('bg-green-50');
  });

  it('renders warning alert', () => {
    render(<Alert type="warning" message="Warning message" />);
    expect(screen.getByText('Warning message')).toBeInTheDocument();
    const container = screen.getByText('Warning message').closest('div');
    expect(container).toHaveClass('bg-yellow-50');
  });

  it('renders error alert', () => {
    render(<Alert type="error" message="Error message" />);
    expect(screen.getByText('Error message')).toBeInTheDocument();
    const container = screen.getByText('Error message').closest('div');
    expect(container).toHaveClass('bg-red-50');
  });

  it('renders info alert', () => {
    render(<Alert type="info" message="Info message" />);
    expect(screen.getByText('Info message')).toBeInTheDocument();
    const container = screen.getByText('Info message').closest('div');
    expect(container).toHaveClass('bg-blue-50');
  });

  it('renders title when provided', () => {
    render(<Alert type="success" title="Success" message="Operation completed" />);
    expect(screen.getByText('Success')).toBeInTheDocument();
    expect(screen.getByText('Operation completed')).toBeInTheDocument();
  });

  it('applies correct border colors', () => {
    const { rerender } = render(<Alert type="success" message="Test" />);
    let container = screen.getByText('Test').closest('div');
    expect(container).toHaveClass('border-green-200');

    rerender(<Alert type="error" message="Test" />);
    container = screen.getByText('Test').closest('div');
    expect(container).toHaveClass('border-red-200');
  });

  it('renders close button when onClose is provided', () => {
    render(
      <Alert type="success" message="Closeable" onClose={jest.fn()} />
    );
    const closeButton = screen.getByText('✕');
    expect(closeButton).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', () => {
    const handleClose = jest.fn();
    render(
      <Alert type="success" message="Closeable" onClose={handleClose} />
    );
    const closeButton = screen.getByText('✕');

    fireEvent.click(closeButton);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('does not render close button when onClose is not provided', () => {
    const { container } = render(
      <Alert type="success" message="Not closeable" />
    );
    const closeButtons = container.querySelectorAll('button');
    expect(closeButtons.length).toBe(0);
  });

  it('displays correct icons for each type', () => {
    const { rerender } = render(<Alert type="success" message="Test" />);
    expect(screen.getByText('✓')).toBeInTheDocument();

    rerender(<Alert type="warning" message="Test" />);
    expect(screen.getByText('⚠')).toBeInTheDocument();

    rerender(<Alert type="error" message="Test" />);
    expect(screen.getByText('✕')).toBeInTheDocument();

    rerender(<Alert type="info" message="Test" />);
    expect(screen.getByText('ℹ')).toBeInTheDocument();
  });

  it('applies text color based on type', () => {
    const { rerender } = render(<Alert type="success" message="Test" />);
    let message = screen.getByText('Test');
    expect(message.closest('div')).toHaveClass('text-green-800');

    rerender(<Alert type="error" message="Test" />);
    message = screen.getByText('Test');
    expect(message.closest('div')).toHaveClass('text-red-800');
  });

  it('renders title with correct styling', () => {
    render(<Alert type="success" title="Success Title" message="Details" />);
    const title = screen.getByText('Success Title');
    expect(title).toHaveClass('font-semibold', 'text-green-900');
  });
});
