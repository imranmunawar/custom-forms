'use client';

import { cn } from '@/lib/cn';

function CheckIcon() {
  return (
    <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none" aria-hidden>
      <path
        d="M2.5 6.5 4.5 8.5 9.5 3.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DotIcon() {
  return <span className="h-2 w-2 rounded-full bg-white" aria-hidden />;
}

export function ChoiceOption({
  label,
  selected,
  disabled,
  mode,
  name,
  onChange,
}: {
  label: string;
  selected: boolean;
  disabled?: boolean;
  mode: 'checkbox' | 'radio';
  name?: string;
  onChange: () => void;
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-sm transition',
        selected
          ? 'border-brand-500/80 bg-gradient-to-br from-brand-50/90 to-white text-slate-900 shadow-sm ring-1 ring-brand-500/20'
          : 'border-slate-200/90 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50/80',
        disabled && 'cursor-not-allowed opacity-55',
      )}
    >
      <input
        type={mode}
        name={name}
        className="sr-only"
        disabled={disabled}
        checked={selected}
        onChange={onChange}
      />
      <span
        className={cn(
          'flex h-5 w-5 shrink-0 items-center justify-center border text-white transition',
          mode === 'radio' ? 'rounded-full' : 'rounded-md',
          selected ? 'border-brand-600 bg-brand-600' : 'border-slate-300 bg-white',
        )}
        aria-hidden
      >
        {selected ? (mode === 'radio' ? <DotIcon /> : <CheckIcon />) : null}
      </span>
      <span className="font-medium leading-snug">{label}</span>
    </label>
  );
}