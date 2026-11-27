'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { selectClass } from '@/components/ui/styles';
import { cn } from '@/lib/cn';

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      className={cn('h-5 w-5 shrink-0 text-slate-400 transition-transform', open && 'rotate-180')}
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden
    >
      <path
        fillRule="evenodd"
        d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.192l3.71-3.96a.75.75 0 1 1 1.08 1.04l-4.24 4.52a.75.75 0 0 1-1.08 0l-4.24-4.52a.75.75 0 0 1 .02-1.06Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg className="h-2.5 w-2.5" viewBox="0 0 12 12" fill="none" aria-hidden>
      <path
        d="M2.5 6.5 4.5 8.5 9.5 3.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MultiSelectDropdown({
  options,
  value,
  onChange,
  disabled,
  placeholder,
  error,
}: {
  options: { value: string; label: string }[];
  value: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  placeholder?: string;
  error?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const selected = new Set(value);
  const labelByValue = new Map(options.map((o) => [o.value, o.label]));

  const summary = (() => {
    if (value.length === 0) return placeholder ?? 'Select options…';
    const labels = value.map((v) => labelByValue.get(v) ?? v);
    if (labels.length <= 2) return labels.join(', ');
    return `${labels.length} options selected`;
  })();

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggle = (val: string) => {
    const next = new Set(selected);
    if (next.has(val)) next.delete(val);
    else next.add(val);
    onChange([...next]);
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        className={cn(
          selectClass,
          'flex w-full items-center justify-between gap-2 text-left',
          value.length === 0 && 'text-slate-400',
          error && 'border-red-300 focus:border-red-500 focus:ring-red-500/20',
          open && 'border-brand-500 ring-2 ring-brand-500/20',
          disabled && 'cursor-not-allowed',
        )}
        onClick={() => !disabled && setOpen((o) => !o)}
      >
        <span className="min-w-0 truncate font-normal text-inherit">{summary}</span>
        <Chevron open={open} />
      </button>

      {value.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {value.map((v) => (
            <span
              key={v}
              className="inline-flex max-w-full items-center rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-900 ring-1 ring-brand-500/20"
            >
              <span className="truncate">{labelByValue.get(v) ?? v}</span>
              {!disabled ? (
                <button
                  type="button"
                  className="ml-1 rounded p-0.5 text-brand-700 hover:bg-brand-100"
                  aria-label={`Remove ${labelByValue.get(v) ?? v}`}
                  onClick={() => toggle(v)}
                >
                  ×
                </button>
              ) : null}
            </span>
          ))}
        </div>
      ) : null}

      {open ? (
        <ul
          id={listId}
          role="listbox"
          aria-multiselectable="true"
          className="absolute z-50 mt-1.5 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200/90 bg-white p-1.5 shadow-lg ring-1 ring-slate-900/5"
        >
          {options.map((o) => {
            const isOn = selected.has(o.value);
            return (
              <li key={o.value} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={isOn}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition',
                    isOn ? 'bg-brand-50 font-medium text-slate-900' : 'text-slate-700 hover:bg-slate-50',
                  )}
                  onClick={() => toggle(o.value)}
                >
                  <span
                    className={cn(
                      'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                      isOn ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-white',
                    )}
                    aria-hidden
                  >
                    {isOn ? <CheckIcon /> : null}
                  </span>
                  {o.label}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}