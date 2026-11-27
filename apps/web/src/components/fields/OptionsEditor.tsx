'use client';

import { inputClass, labelClass } from '@/components/ui/styles';
import { cn } from '@/lib/cn';

export interface OptionDraft {
  value: string;
  label: string;
}

const ROW_GRID =
  'grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_5.5rem] sm:items-center sm:gap-x-4';

function TrashIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
      <path
        fillRule="evenodd"
        d="M8.75 3.75a.75.75 0 0 0-1.5 0v.5h-2.5a.75.75 0 0 0 0 1.5h9a.75.75 0 0 0 0-1.5H9.25v-.5ZM6.5 7.5v8.25a1.5 1.5 0 0 0 1.5 1.5h4.5a1.5 1.5 0 0 0 1.5-1.5V7.5h-7.5ZM9 10a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 9 10Zm4 0a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5a.75.75 0 0 1 .75-.75Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
      <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
    </svg>
  );
}

function FieldCell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wide text-slate-400 sm:hidden">
        {title}
      </span>
      {children}
    </div>
  );
}

export function OptionsEditor({
  options,
  onChange,
  disabled,
  readOnly,
}: {
  options: OptionDraft[];
  onChange: (next: OptionDraft[]) => void;
  disabled?: boolean;
  readOnly?: boolean;
}) {
  const locked = Boolean(disabled || readOnly);
  return (
    <fieldset className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm" disabled={locked}>
      <legend className="sr-only">Options</legend>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <span className={cn(labelClass, 'text-sm font-semibold text-slate-900')}>Options</span>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
          {options.length} {options.length === 1 ? 'choice' : 'choices'}
        </span>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-slate-500">
        {readOnly ? (
          <>These values come from the field catalogue and cannot be changed on this form.</>
        ) : (
          <>
            <strong className="font-medium text-slate-700">Label</strong> is shown to users;{' '}
            <strong className="font-medium text-slate-700">value</strong> is stored in submissions.
          </>
        )}
      </p>

      <div className="mt-4 space-y-3">
        <div
          className={cn(
            ROW_GRID,
            'hidden px-1 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:grid',
          )}
          aria-hidden
        >
          <span>Label</span>
          <span>Value</span>
          <span />
        </div>

        <ul className="space-y-3">
          {options.map((opt, index) => (
            <li
              key={index}
              className={cn(
                ROW_GRID,
                readOnly && 'sm:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]',
                'rounded-lg border border-slate-200/90 bg-slate-50/40 p-3 sm:border-0 sm:bg-transparent sm:p-0',
              )}
            >
              <FieldCell title="Label">
                <input
                  className={inputClass}
                  placeholder="e.g. High priority"
                  aria-label={`Option ${index + 1} label`}
                  value={opt.label}
                  disabled={locked}
                  readOnly={readOnly}
                  onChange={(e) => {
                    const next = [...options];
                    next[index] = { ...next[index], label: e.target.value };
                    onChange(next);
                  }}
                />
              </FieldCell>
              <FieldCell title="Value">
                <input
                  className={cn(inputClass, 'font-mono text-xs')}
                  placeholder="e.g. high"
                  aria-label={`Option ${index + 1} value`}
                  value={opt.value}
                  disabled={locked}
                  readOnly={readOnly}
                  onChange={(e) => {
                    const next = [...options];
                    next[index] = { ...next[index], value: e.target.value };
                    onChange(next);
                  }}
                />
              </FieldCell>
              {readOnly ? null : (
                <div className="flex items-end justify-stretch sm:items-center">
                  <button
                    type="button"
                    title="Remove option"
                    aria-label={`Remove option ${index + 1}`}
                    className={cn(
                      'inline-flex h-11 w-full items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition',
                      'hover:border-red-200 hover:bg-red-50 hover:text-red-700',
                      'disabled:cursor-not-allowed disabled:opacity-40',
                    )}
                    disabled={locked || options.length <= 1}
                    onClick={() => onChange(options.filter((_, i) => i !== index))}
                  >
                    <TrashIcon />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>

        {readOnly ? null : (
          <button
            type="button"
            disabled={locked}
            className={cn(
              'flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/50 py-3 text-sm font-medium text-slate-600 transition',
              'hover:border-brand-400 hover:bg-brand-50/50 hover:text-brand-800',
              'disabled:cursor-not-allowed disabled:opacity-50',
            )}
            onClick={() =>
              onChange([
                ...options,
                { value: `option_${options.length + 1}`, label: `Option ${options.length + 1}` },
              ])
            }
          >
            <PlusIcon />
            Add option
          </button>
        )}
      </div>
    </fieldset>
  );
}