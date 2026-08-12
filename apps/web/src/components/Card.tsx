import React from 'react';
import clsx from 'clsx';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  elevated?: boolean;
}

export const Card: React.FC<CardProps> = ({ children, elevated = false, className, ...props }) => {
  return (
    <div
      className={clsx(
        'rounded-lg bg-white border border-gray-200',
        elevated && 'shadow-lg',
        !elevated && 'shadow-sm',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  title?: string;
}

export const CardHeader: React.FC<CardHeaderProps> = ({ children, title, className, ...props }) => {
  return (
    <div className={clsx('border-b border-gray-200 px-6 py-4', className)} {...props}>
      {title && <h2 className="text-lg font-semibold text-gray-900">{title}</h2>}
      {children}
    </div>
  );
};

interface CardBodyProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export const CardBody: React.FC<CardBodyProps> = ({ children, className, ...props }) => {
  return (
    <div className={clsx('px-6 py-4', className)} {...props}>
      {children}
    </div>
  );
};

interface CardFooterProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export const CardFooter: React.FC<CardFooterProps> = ({ children, className, ...props }) => {
  return (
    <div className={clsx('border-t border-gray-200 px-6 py-4', className)} {...props}>
      {children}
    </div>
  );
};
