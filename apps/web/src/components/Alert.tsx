import React from 'react';
import clsx from 'clsx';

interface AlertProps {
  type: 'success' | 'warning' | 'error' | 'info';
  title?: string;
  message: string;
  onClose?: () => void;
}

export const Alert: React.FC<AlertProps> = ({ type, title, message, onClose }) => {
  const typeStyles = {
    success: {
      bg: 'bg-green-50',
      border: 'border-green-200',
      text: 'text-green-800',
      title: 'text-green-900',
      icon: '✓',
    },
    warning: {
      bg: 'bg-yellow-50',
      border: 'border-yellow-200',
      text: 'text-yellow-800',
      title: 'text-yellow-900',
      icon: '⚠',
    },
    error: {
      bg: 'bg-red-50',
      border: 'border-red-200',
      text: 'text-red-800',
      title: 'text-red-900',
      icon: '✕',
    },
    info: {
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      text: 'text-blue-800',
      title: 'text-blue-900',
      icon: 'ℹ',
    },
  };

  const style = typeStyles[type];

  return (
    <div className={clsx('rounded-lg border p-4', style.bg, style.border)}>
      <div className="flex items-start justify-between">
        <div className="flex items-start">
          <span className={clsx('text-lg font-bold', style.text)}>{style.icon}</span>
          <div className="ml-3">
            {title && <h3 className={clsx('font-semibold', style.title)}>{title}</h3>}
            <p className={clsx('mt-1 text-sm', style.text)}>{message}</p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className={clsx('text-lg font-bold', style.text, 'hover:opacity-70')}
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
};
