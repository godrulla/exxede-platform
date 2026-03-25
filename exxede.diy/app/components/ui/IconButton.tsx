import React from 'react';
import { cn } from '~/lib/utils';

interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: string;
  size?: 'sm' | 'md' | 'lg';
}

export function IconButton({ icon, size = 'md', className, ...props }: IconButtonProps) {
  const sizeClasses = {
    sm: 'w-8 h-8 text-sm',
    md: 'w-10 h-10 text-base',
    lg: 'w-12 h-12 text-lg',
  };

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center rounded-lg border border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none',
        'hover:bg-gray-100 dark:hover:bg-gray-800',
        sizeClasses[size],
        className
      )}
      {...props}
    >
      <i className={cn(icon, 'shrink-0')} />
    </button>
  );
}