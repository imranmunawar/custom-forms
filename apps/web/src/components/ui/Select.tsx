import { cn } from '@/lib/cn';
import { SelectHTMLAttributes } from 'react';
import { hintClass, inputClass, labelClass } from './styles';

export function Select({
  label,
  hint,
  reserveHintSpace,
  children,
  className,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label?: string; hint?: string; reserveHintSpace?: boolean }) {
  const showHintFooter = Boolean(hint) || reserveHintSpace;
  return (
    <label className="block space-y-1.5">
      {label ? <span className={labelClass}>{label}</span> : null}
      <select className={cn(inputClass, className)} {...props}>
        {children}
      </select>
      {showHintFooter ? <span className={hintClass}>{hint ?? '\u00a0'}</span> : null}
    </label>
  );
}