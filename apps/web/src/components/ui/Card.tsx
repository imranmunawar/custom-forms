import { cn } from '@/lib/cn';
import { cardClass } from './styles';

export function Card({
  children,
  className,
  padding = 'md',
}: {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}) {
  const pad = { none: '', sm: 'p-4', md: 'p-6', lg: 'p-8' }[padding];
  return <div className={cn(cardClass, pad, className)}>{children}</div>;
}