import React from 'react';
import clsx from 'clsx';
import { Card, CardBody } from './Card';

interface MetricCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  trend?: 'up' | 'down' | 'stable';
  trendValue?: number;
  icon?: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger';
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  subtext,
  trend,
  trendValue,
  icon,
  variant = 'default',
}) => {
  const variantColors = {
    default: 'border-l-4 border-l-blue-500',
    success: 'border-l-4 border-l-green-500',
    warning: 'border-l-4 border-l-yellow-500',
    danger: 'border-l-4 border-l-red-500',
  };

  const trendIcon = {
    up: '↑',
    down: '↓',
    stable: '→',
  };

  const trendColor = {
    up: 'text-green-600',
    down: 'text-red-600',
    stable: 'text-gray-600',
  };

  return (
    <Card className={variantColors[variant]}>
      <CardBody>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-gray-600 text-sm font-medium">{label}</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">{value}</p>
            {subtext && <p className="mt-1 text-gray-500 text-xs">{subtext}</p>}
          </div>
          {icon && <div className="text-3xl text-gray-400">{icon}</div>}
        </div>
        {trend && trendValue !== undefined && (
          <div className={clsx('mt-4 text-sm font-semibold', trendColor[trend])}>
            {trendIcon[trend]} {trendValue.toFixed(1)}%
          </div>
        )}
      </CardBody>
    </Card>
  );
};
