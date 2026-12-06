import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
export { cn };

// Activity prices are rough per-person estimates in US dollars.
export function formatPrice(amount: number | string | null | undefined) {
  const value = Number(amount ?? 0);
  if (!Number.isFinite(value) || value <= 0) return 'Free';
  return `US$${value % 1 === 0 ? value.toFixed(0) : value.toFixed(2)}`;
}
