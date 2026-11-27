import { cn } from '@/lib/cn';
import { TextareaHTMLAttributes } from 'react';
import { inputClass, labelClass } from './styles';

export function Textarea({
  label,
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  return (
    <label className="block space-y-1.5">
      {label ? <span className={labelClass}>{label}</span> : null}
      <textarea className={cn(inputClass, 'min-h-[6rem] resize-y font-mono', className)} {...props} />
    </label>
  );
}