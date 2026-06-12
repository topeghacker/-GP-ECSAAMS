import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ToastProps {
  title: string;
  description?: string;
  className?: string;
  variant?: 'info' | 'success' | 'error';
}

const variantStyles = {
  info: 'border-border bg-muted/70',
  success: 'border-emerald-200 bg-emerald-50/90 text-emerald-950 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-50',
  error: 'border-red-200 bg-red-50/90 text-red-950 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-50',
} as const;

const descriptionStyles = {
  info: 'text-muted-foreground',
  success: 'text-emerald-800/90 dark:text-emerald-100/80',
  error: 'text-red-800/90 dark:text-red-100/80',
} as const;

export function Toast({ title, description, className, variant = 'info' }: ToastProps) {
  const Icon = variant === 'success' ? CheckCircle2 : variant === 'error' ? AlertCircle : Info;

  return (
    <div className={cn('flex gap-3 rounded-2xl border p-4 text-sm', variantStyles[variant], className)}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        <p className="font-medium">{title}</p>
        {description ? <p className={cn('mt-1', descriptionStyles[variant])}>{description}</p> : null}
      </div>
    </div>
  );
}
