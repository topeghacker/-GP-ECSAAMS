import { CheckCircle2, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ToastProps {
  title: string;
  description?: string;
  className?: string;
  variant?: 'info' | 'success';
}

export function Toast({ title, description, className, variant = 'info' }: ToastProps) {
  const Icon = variant === 'success' ? CheckCircle2 : Info;

  return (
    <div className={cn('flex gap-3 rounded-2xl border border-border bg-muted/70 p-4 text-sm', className)}>
      <Icon className="mt-0.5 h-4 w-4 text-primary" />
      <div>
        <p className="font-medium">{title}</p>
        {description ? <p className="mt-1 text-muted-foreground">{description}</p> : null}
      </div>
    </div>
  );
}
