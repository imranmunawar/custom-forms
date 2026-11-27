import { cn } from '@/lib/cn';

export function Badge({
  children,
  tone = 'neutral',
}: {
  children: React.ReactNode;
  tone?: 'neutral' | 'system' | 'success' | 'warning' | 'brand';
}) {
  const tones = {
    neutral: 'bg-slate-100 text-slate-700',
    system: 'bg-indigo-50 text-indigo-800 ring-1 ring-indigo-100',
    success: 'bg-emerald-50 text-emerald-800',
    warning: 'bg-amber-50 text-amber-900',
    brand: 'bg-brand-50 text-brand-800',
  };
  return (
    <span className={cn('inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium', tones[tone])}>
      {children}
    </span>
  );
}