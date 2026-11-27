import { cn } from '@/lib/cn';
import { InputHTMLAttributes } from 'react';
import { hintClass, inputClass, labelClass } from './styles';

export function Input({
  label,
  hint,
  reserveHintSpace,
  className,
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label?: string; hint?: string; reserveHintSpace?: boolean }) {
  const inputId = id ?? props.name;
  const showHintFooter = Boolean(hint) || reserveHintSpace;
  return (
    <label className="block space-y-1.5">
      {label ? <span className={labelClass}>{label}</span> : null}
      <input id={inputId} className={cn(inputClass, className)} {...props} />
      {showHintFooter ? <span className={hintClass}>{hint ?? '\u00a0'}</span> : null}
    </label>
  );
}