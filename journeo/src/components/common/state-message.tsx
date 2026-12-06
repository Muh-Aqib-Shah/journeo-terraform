import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

import { EmptyPlane, LoadingPlane, LostMap, StormPlane } from './illustrations';

// One look for every loading, empty, error and not-found moment.
const ART = {
  empty: EmptyPlane,
  error: StormPlane,
  'not-found': LostMap,
  loading: LoadingPlane,
};

interface StateMessageProps {
  variant?: keyof typeof ART;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  size?: 'sm' | 'md';
  className?: string;
}

export function StateMessage({
  variant = 'empty',
  title,
  description,
  action,
  size = 'md',
  className,
}: StateMessageProps) {
  const Art = ART[variant];
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      aria-live="polite"
      className={cn(
        'mx-auto flex w-full max-w-md flex-col items-center px-6 text-center',
        size === 'md' ? 'py-14' : 'py-6',
        className,
      )}
    >
      <Art
        className={cn(
          'text-foreground',
          size === 'md' ? 'h-36 w-52' : 'h-24 w-36',
        )}
      />
      <p
        className={cn(
          'mt-5 font-semibold tracking-tight text-foreground',
          size === 'md' ? 'text-xl' : 'text-base',
        )}
      >
        {title}
      </p>
      {description && (
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {description}
        </p>
      )}
      {action && (
        <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>
      )}
    </div>
  );
}
