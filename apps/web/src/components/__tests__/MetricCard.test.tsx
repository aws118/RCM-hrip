import React from 'react';
import { render, screen } from '@testing-library/react';
import { MetricCard } from '../MetricCard';

describe('MetricCard Component', () => {
  it('renders label and value', () => {
    render(<MetricCard label="Total Claims" value={342} />);
    expect(screen.getByText('Total Claims')).toBeInTheDocument();
    expect(screen.getByText('342')).toBeInTheDocument();
  });

  it('renders string values', () => {
    render(<MetricCard label="Collection Rate" value="92.9%" />);
    expect(screen.getByText('92.9%')).toBeInTheDocument();
  });

  it('renders subtext when provided', () => {
    render(
      <MetricCard label="Submitted" value="90.6%" subtext="310 claims" />
    );
    expect(screen.getByText('310 claims')).toBeInTheDocument();
  });

  it('applies default variant styling', () => {
    const { container } = render(<MetricCard label="Test" value="100" />);
    const card = container.querySelector('[class*="border-l"]');
    expect(card).toHaveClass('border-l-blue-500');
  });

  it('applies success variant', () => {
    const { container } = render(
      <MetricCard label="Test" value="100" variant="success" />
    );
    const card = container.querySelector('[class*="border-l"]');
    expect(card).toHaveClass('border-l-green-500');
  });

  it('applies warning variant', () => {
    const { container } = render(
      <MetricCard label="Test" value="100" variant="warning" />
    );
    const card = container.querySelector('[class*="border-l"]');
    expect(card).toHaveClass('border-l-yellow-500');
  });

  it('applies danger variant', () => {
    const { container } = render(
      <MetricCard label="Test" value="100" variant="danger" />
    );
    const card = container.querySelector('[class*="border-l"]');
    expect(card).toHaveClass('border-l-red-500');
  });

  it('renders trend indicator for upward trend', () => {
    render(
      <MetricCard label="Growth" value="100" trend="up" trendValue={5.5} />
    );
    expect(screen.getByText('↑ 5.5%')).toBeInTheDocument();
  });

  it('renders trend indicator for downward trend', () => {
    render(
      <MetricCard label="Decline" value="100" trend="down" trendValue={3.2} />
    );
    expect(screen.getByText('↓ 3.2%')).toBeInTheDocument();
  });

  it('renders trend indicator for stable trend', () => {
    render(
      <MetricCard label="Stable" value="100" trend="stable" trendValue={0} />
    );
    expect(screen.getByText('→ 0.0%')).toBeInTheDocument();
  });

  it('applies correct trend colors', () => {
    const { rerender } = render(
      <MetricCard label="Test" value="100" trend="up" trendValue={5} />
    );
    let trendText = screen.getByText(/↑/);
    expect(trendText).toHaveClass('text-green-600');

    rerender(
      <MetricCard label="Test" value="100" trend="down" trendValue={5} />
    );
    trendText = screen.getByText(/↓/);
    expect(trendText).toHaveClass('text-red-600');

    rerender(
      <MetricCard label="Test" value="100" trend="stable" trendValue={5} />
    );
    trendText = screen.getByText(/→/);
    expect(trendText).toHaveClass('text-gray-600');
  });

  it('renders icon when provided', () => {
    render(
      <MetricCard label="Test" value="100" icon="📊" />
    );
    expect(screen.getByText('📊')).toBeInTheDocument();
  });

  it('formats large numbers correctly', () => {
    render(<MetricCard label="Revenue" value={1000000} />);
    expect(screen.getByText('1000000')).toBeInTheDocument();
  });

  it('does not render trend section without trend prop', () => {
    const { container } = render(
      <MetricCard label="Test" value="100" />
    );
    const trendSection = container.querySelector('[class*="text-green"]');
    expect(trendSection).not.toBeInTheDocument();
  });

  it('handles missing trendValue gracefully', () => {
    const { container } = render(
      <MetricCard label="Test" value="100" trend="up" />
    );
    const trendText = container.querySelector('[class*="font-semibold"]');
    expect(trendText).not.toHaveTextContent('undefined');
  });
});
