'use client';

import { defaultRepeatableTableConfig, FieldPlacementSchema, FieldType, isCalculatedFieldType } from '@wurqi/shared';
import { choiceGroupClass, hintClass, inputClass, inputReadOnlyClass, selectClass } from '@/components/ui/styles';
import { fieldIsFormulaDriven } from '@/lib/form-formulas';
import { cn } from '@/lib/cn';
import { ChoiceOption } from './ChoiceOption';
import { MultiSelectDropdown } from './MultiSelectDropdown';
import { RepeatableTableField } from './RepeatableTableField';

export interface FieldRendererProps {
  field: FieldPlacementSchema;
  value: unknown;
  onChange: (value: unknown) => void;
  disabled?: boolean;
  /** Computed / formula fields: read-only input, same visual weight as editable fields */
  computed?: boolean;
  error?: string;
  required?: boolean;
}

function IntegrationStub({ label }: { label: string }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600">
      {label} — connects to Wurqi when merged into the main platform.
    </div>
  );
}

function OptionsMissing({ fieldType }: { fieldType: string }) {
  return (
    <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
      No options are defined for this {fieldType.replace(/_/g, ' ')} field. Add choices on the{' '}
      <strong>Fields</strong> page, then save and refresh the form.
    </p>
  );
}

function labelFor(field: FieldPlacementSchema) {
  return field.labelOverride ?? field.fieldKey;
}

function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (value === undefined || value === null || value === '') return [];
  return [String(value)];
}

function SelectChevron() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden>
      <path
        fillRule="evenodd"
        d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.192l3.71-3.96a.75.75 0 1 1 1.08 1.04l-4.24 4.52a.75.75 0 0 1-1.08 0l-4.24-4.52a.75.75 0 0 1 .02-1.06Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function baseInput(
  field: FieldPlacementSchema,
  value: unknown,
  onChange: (v: unknown) => void,
  disabled?: boolean,
  type = 'text',
  error?: boolean,
  computed?: boolean,
) {
  const locked = Boolean(computed || field.readOnly);
  return (
    <input
      type={type}
      className={cn(
        inputClass,
        locked && inputReadOnlyClass,
        error && 'border-red-300 focus:border-red-500 focus:ring-red-500/20',
      )}
      placeholder={field.placeholder}
      value={value === undefined || value === null ? '' : String(value)}
      disabled={disabled && !computed}
      readOnly={locked}
      tabIndex={locked ? -1 : undefined}
      onChange={(e) => onChange(e.target.value)}
      aria-invalid={error ? true : undefined}
      aria-readonly={locked ? true : undefined}
    />
  );
}

function DropdownField({ field, value, onChange, disabled, error }: FieldRendererProps) {
  const options = field.options ?? [];
  if (!options.length) return <OptionsMissing fieldType="dropdown" />;
  return (
    <div className="relative">
      <select
        className={cn(selectClass, error && 'border-red-300 focus:border-red-500 focus:ring-red-500/20')}
        disabled={disabled || field.readOnly}
        value={value === undefined || value === null ? '' : String(value)}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">{field.placeholder ?? 'Select an option…'}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400">
        <SelectChevron />
      </span>
    </div>
  );
}

function MultiSelectField({ field, value, onChange, disabled, error }: FieldRendererProps) {
  const options = field.options ?? [];
  if (!options.length) return <OptionsMissing fieldType="multi_select" />;
  const selectedValues = asStringArray(value);
  return (
    <MultiSelectDropdown
      options={options.map((o) => ({ value: o.value, label: o.label }))}
      value={selectedValues}
      onChange={(next) => onChange(next)}
      disabled={disabled || field.readOnly}
      placeholder={field.placeholder ?? 'Select options…'}
      error={Boolean(error)}
    />
  );
}

function RadioField({ field, value, onChange, disabled, error }: FieldRendererProps) {
  const options = field.options ?? [];
  if (!options.length) return <OptionsMissing fieldType="radio" />;
  const name = `radio-${field.id}`;
  return (
    <fieldset className={cn(choiceGroupClass, 'border-0 p-0')}>
      {options.map((o) => (
        <ChoiceOption
          key={o.value}
          mode="radio"
          name={name}
          label={o.label}
          selected={String(value ?? '') === o.value}
          disabled={disabled || field.readOnly}
          onChange={() => onChange(o.value)}
        />
      ))}
    </fieldset>
  );
}

function CheckboxGroupField({ field, value, onChange, disabled, error }: FieldRendererProps) {
  const options = field.options ?? [];
  if (!options.length) return <OptionsMissing fieldType="checkbox" />;
  const selected = new Set(asStringArray(value));
  return (
    <div className={choiceGroupClass} aria-invalid={error ? true : undefined}>
      {options.map((o) => (
        <ChoiceOption
          key={o.value}
          mode="checkbox"
          label={o.label}
          selected={selected.has(o.value)}
          disabled={disabled || field.readOnly}
          onChange={() => {
            const next = new Set(selected);
            if (next.has(o.value)) next.delete(o.value);
            else next.add(o.value);
            onChange([...next]);
          }}
        />
      ))}
    </div>
  );
}

const RENDERERS: Partial<Record<FieldType, React.FC<FieldRendererProps>>> = {
  text: ({ field, value, onChange, disabled, computed, error }) =>
    baseInput(field, value, onChange, disabled, 'text', Boolean(error), computed),
  email: ({ field, value, onChange, disabled, error }) =>
    baseInput(field, value, onChange, disabled, 'email', Boolean(error)),
  url: ({ field, value, onChange, disabled, error }) =>
    baseInput(field, value, onChange, disabled, 'url', Boolean(error)),
  number: ({ field, value, onChange, disabled, computed, error }) =>
    baseInput(field, value, onChange, disabled, 'number', Boolean(error), computed),
  currency: ({ field, value, onChange, disabled, computed, error }) =>
    baseInput(field, value, onChange, disabled, 'number', Boolean(error), computed),
  percentage: ({ field, value, onChange, disabled, computed, error }) =>
    baseInput(field, value, onChange, disabled, 'number', Boolean(error), computed),
  number_lines: ({ field, value, onChange, disabled, error }) => {
    const lines = Array.isArray(value) ? value.map(String) : [];
    const text = lines.join('\n');
  const parsedCount = lines.length;
    return (
      <div className="space-y-1.5">
        <textarea
          className={cn(
            inputClass,
            'min-h-[7rem] h-auto resize-y font-mono text-sm',
            error && 'border-red-300 focus:border-red-500 focus:ring-red-500/20',
          )}
          placeholder={'1200\n450\n89.50'}
          disabled={disabled || field.readOnly}
          value={text}
          onChange={(e) => {
            const nums = e.target.value
              .split(/\r?\n/)
              .map((line) => line.trim())
              .filter(Boolean)
              .map(Number)
              .filter((n) => !Number.isNaN(n));
            onChange(nums);
          }}
          aria-invalid={error ? true : undefined}
        />
        <p className="text-xs text-slate-500">
          One amount per line
          {parsedCount > 0 ? (
            <>
              {' '}
              — <span className="font-medium text-slate-700">{parsedCount}</span> value
              {parsedCount === 1 ? '' : 's'}; use <span className="font-mono">SUM(...)</span> in a formula for totals.
            </>
          ) : null}
        </p>
      </div>
    );
  },
  date: ({ field, value, onChange, disabled, error }) =>
    baseInput(field, value, onChange, disabled, 'date', Boolean(error)),
  time: ({ field, value, onChange, disabled, error }) =>
    baseInput(field, value, onChange, disabled, 'time', Boolean(error)),
  datetime: ({ field, value, onChange, disabled, error }) =>
    baseInput(field, value, onChange, disabled, 'datetime-local', Boolean(error)),
  textarea: ({ field, value, onChange, disabled, error }) => (
    <textarea
      className={cn(inputClass, 'min-h-[6rem] h-auto resize-y', error && 'border-red-300 focus:border-red-500 focus:ring-red-500/20')}
      placeholder={field.placeholder}
      disabled={disabled || field.readOnly}
      value={value === undefined || value === null ? '' : String(value)}
      onChange={(e) => onChange(e.target.value)}
      aria-invalid={error ? true : undefined}
    />
  ),
  dropdown: (props) => <DropdownField {...props} />,
  multi_select: (props) => <MultiSelectField {...props} />,
  radio: (props) => <RadioField {...props} />,
  checkbox: (props) => <CheckboxGroupField {...props} />,
  yes_no: ({ field, value, onChange, disabled }) => (
    <ChoiceOption
      mode="checkbox"
      label="Yes"
      selected={Boolean(value)}
      disabled={disabled || field.readOnly}
      onChange={() => onChange(!value)}
    />
  ),
  toggle: ({ field, value, onChange, disabled }) => (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(value)}
      disabled={disabled || field.readOnly}
      className={cn(
        'relative h-7 w-12 rounded-full transition focus:outline-none focus:ring-2 focus:ring-brand-500/30',
        value ? 'bg-brand-600' : 'bg-slate-300',
        disabled && 'opacity-50',
      )}
      onClick={() => onChange(!value)}
    >
      <span
        className={cn(
          'absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition',
          value ? 'left-[1.35rem]' : 'left-0.5',
        )}
      />
    </button>
  ),
  formula: ({ field, value, disabled, computed, error }) =>
    baseInput(field, value, () => {}, disabled, 'number', Boolean(error), computed ?? true),
  calculated_number: ({ field, value, disabled, computed, error }) =>
    baseInput(field, value, () => {}, disabled, 'number', Boolean(error), computed ?? true),
  calculated_currency: ({ field, value, disabled, computed, error }) =>
    baseInput(field, value, () => {}, disabled, 'number', Boolean(error), computed ?? true),
  user: () => <IntegrationStub label="User picker" />,
  team: () => <IntegrationStub label="Team picker" />,
  work_item: () => <IntegrationStub label="Work Item picker" />,
  attachment: () => <IntegrationStub label="Attachment upload" />,
  image: () => <IntegrationStub label="Image upload" />,
  repeatable_table: ({ field, value, onChange, disabled }) => (
    <RepeatableTableField
      config={field.table ?? defaultRepeatableTableConfig()}
      value={value}
      onChange={onChange}
      disabled={disabled || field.readOnly}
    />
  ),
  rating: ({ field, value, onChange, disabled }) => (
    <input
      type="range"
      min={1}
      max={5}
      className="w-full accent-brand-600"
      disabled={disabled || field.readOnly}
      value={typeof value === 'number' ? value : 3}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  ),
};

export function FieldControl(props: FieldRendererProps) {
  const Renderer =
    RENDERERS[props.field.fieldType] ??
    ((p: FieldRendererProps) => {
      if (isCalculatedFieldType(p.field.fieldType)) {
        return baseInput(p.field, p.value, () => {}, p.disabled, 'number', Boolean(p.error), p.computed ?? true);
      }
      return baseInput(p.field, p.value, p.onChange, p.disabled, 'text', Boolean(p.error), p.computed);
    });

  const showCalculatedBadge =
    Boolean(props.field.formulaExpression) ||
    isCalculatedFieldType(props.field.fieldType as FieldType) ||
    fieldIsFormulaDriven(props.field);
  const description = props.field.descriptionOverride?.trim();

  return (
    <div className="flex h-full flex-col gap-2">
      <div>
        <div className="flex min-h-[1.25rem] flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-sm font-semibold tracking-tight text-slate-800">
            {labelFor(props.field)}
            {props.required || props.field.required ? (
              <span className="ml-0.5 font-bold text-red-500" aria-hidden>
                *
              </span>
            ) : null}
          </span>
          {showCalculatedBadge ? (
            <span className="inline-flex shrink-0 items-center rounded-md bg-indigo-50 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-indigo-700 ring-1 ring-indigo-100/80">
              Calculated
            </span>
          ) : null}
        </div>
        <p className={cn(hintClass, !description && 'invisible select-none')} aria-hidden={!description}>
          {description ?? '\u00a0'}
        </p>
      </div>
      <div className="mt-auto">
        <Renderer {...props} />
      </div>
      {props.error ? (
        <p className="text-xs font-medium text-red-600" role="alert">
          {props.error}
        </p>
      ) : null}
    </div>
  );
}