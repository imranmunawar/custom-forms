'use client';

import { groupSummaryDisplayRows, RepeatableTableColumn, RepeatableTableConfig, RepeatableTableSummary, RepeatableTableValue } from '@wurqi/shared';
import { IconButton } from '@/components/ui/IconButton';
import { inputClass, selectClass } from '@/components/ui/styles';
import { cn } from '@/lib/cn';

const cellInputClass = cn(inputClass, 'h-9 min-h-9 rounded-lg px-2.5 py-1 shadow-none');
const cellSelectClass = cn(selectClass, 'h-9 min-h-9 rounded-lg px-2.5 py-1 pr-8 shadow-none');

function asValue(value: unknown): RepeatableTableValue {
  if (Array.isArray(value)) return { rows: value.filter((row) => row && typeof row === 'object') as Record<string, unknown>[], summaries: {} };
  if (value && typeof value === 'object' && Array.isArray((value as RepeatableTableValue).rows)) {
    const record = value as RepeatableTableValue;
    return { rows: record.rows, summaries: record.summaries ?? {} };
  }
  return { rows: [], summaries: {} };
}

function blankRow(config: RepeatableTableConfig): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  for (const column of config.columns) {
    if (column.autoNumber || column.formulaExpression) continue;
    if (column.defaultValue !== undefined) row[column.key] = column.defaultValue;
    else if (column.fieldType === 'checkbox' || column.fieldType === 'yes_no') row[column.key] = false;
  }
  return row;
}

function formatSummary(summaryOutput: string | undefined, value: unknown): string {
  if (value == null || value === '') return '—';
  if (typeof value === 'number') {
    return new Intl.NumberFormat('en-GB', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(value);
  }
  return String(value);
}

function alignClass(align: RepeatableTableColumn['align']) {
  if (align === 'center') return 'justify-center text-center';
  if (align === 'right') return 'justify-end text-right';
  return 'justify-start text-left';
}

function CellEditor({
  column,
  value,
  disabled,
  onChange,
}: {
  column: RepeatableTableColumn;
  value: unknown;
  disabled: boolean;
  onChange: (value: unknown) => void;
}) {
  const locked = disabled || column.readOnly || column.autoNumber || Boolean(column.formulaExpression);
  if (column.autoNumber || column.formulaExpression) {
    const shown =
      column.fieldType === 'currency' || column.formulaExpression
        ? formatSummary(column.fieldType === 'currency' ? 'currency' : 'number', value)
        : value == null
          ? ''
          : String(value);
    return (
      <span
        className={cn(
          'block min-h-9 px-1 py-2 text-sm font-medium tabular-nums',
          column.autoNumber ? 'text-slate-500' : 'text-slate-800',
          column.align === 'center' ? 'text-center' : column.align === 'right' ? 'text-left md:text-right' : 'text-left',
        )}
      >
        {shown || '—'}
      </span>
    );
  }
  if (column.fieldType === 'checkbox') {
    return (
      <input
        type="checkbox"
        className="h-4 w-4 rounded border-slate-300 text-brand-600"
        checked={Boolean(value)}
        disabled={locked}
        onChange={(e) => onChange(e.target.checked)}
        aria-label={column.label}
      />
    );
  }
  if (column.fieldType === 'yes_no') {
    return (
      <select
        className={cellSelectClass}
        disabled={locked}
        value={value === true ? 'yes' : value === false ? 'no' : ''}
        onChange={(e) => onChange(e.target.value === 'yes')}
        aria-label={column.label}
      >
        <option value="">Select…</option>
        <option value="yes">Yes</option>
        <option value="no">No</option>
      </select>
    );
  }
  if (column.fieldType === 'dropdown') {
    return (
      <select
        className={cellSelectClass}
        disabled={locked}
        value={typeof value === 'string' ? value : ''}
        onChange={(e) => onChange(e.target.value)}
        aria-label={column.label}
      >
        <option value="">Select…</option>
        {(column.options ?? []).map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }
  const inputType =
    column.fieldType === 'number' || column.fieldType === 'currency' || column.fieldType === 'percentage'
      ? 'number'
      : column.fieldType === 'date'
        ? 'date'
        : column.fieldType === 'time'
          ? 'time'
          : column.fieldType === 'datetime'
            ? 'datetime-local'
            : column.fieldType === 'email'
              ? 'email'
              : column.fieldType === 'url'
                ? 'url'
                : 'text';
  return (
    <input
      className={cn(
        cellInputClass,
        'tabular-nums',
        inputType === 'number' ? 'w-full md:ml-auto md:max-w-[10rem]' : 'min-w-[8rem] w-full',
        alignClass(column.align),
      )}
      type={inputType}
      step={inputType === 'number' ? 'any' : undefined}
      disabled={locked}
      aria-label={column.label}
      value={value == null ? '' : String(value)}
      onChange={(e) => {
        if (inputType === 'number') onChange(e.target.value === '' ? null : Number(e.target.value));
        else onChange(e.target.value);
      }}
    />
  );
}

export function RepeatableTableField({
  config,
  value,
  onChange,
  disabled,
}: {
  config: RepeatableTableConfig;
  value: unknown;
  onChange: (value: RepeatableTableValue) => void;
  disabled?: boolean;
}) {
  const current = asValue(value);
  const canEdit = !disabled && config.permissions?.editRows !== false;
  const showSummaries = config.permissions?.viewSummaries !== false && config.summaries.length > 0;
  const atMax = config.maxRows != null && current.rows.length >= config.maxRows;
  const atMin = current.rows.length <= Math.max(config.minRows, config.allowRemoveRows ? 0 : config.initialRows);

  const commit = (rows: Record<string, unknown>[]) => onChange({ rows, summaries: current.summaries });

  const updateCell = (index: number, key: string, cell: unknown) => {
    commit(current.rows.map((row, rowIndex) => (rowIndex === index ? { ...row, [key]: cell } : row)));
  };

  const table = (
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full table-fixed border-separate border-spacing-0 text-sm">
        <colgroup>
          {config.columns.map((column) => {
            const numeric = column.fieldType === 'number' || column.fieldType === 'currency' || column.fieldType === 'percentage';
            const width = column.autoNumber ? '7.5rem' : column.width ?? (numeric ? '10.5rem' : undefined);
            return <col key={column.id} style={{ width }} />;
          })}
          {canEdit ? <col style={{ width: '5.75rem' }} /> : null}
        </colgroup>
        <thead>
          <tr className="bg-slate-50/90 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {config.columns.map((column) => (
              <th
                key={column.id}
                className={cn('whitespace-nowrap border-b border-slate-200 px-3 py-2.5', alignClass(column.align))}
              >
                {column.label}
                {column.required ? <span className="ml-0.5 text-red-500">*</span> : null}
              </th>
            ))}
            {canEdit ? <th className="w-24 border-b border-slate-200 px-2 py-2.5" /> : null}
          </tr>
        </thead>
        <tbody>
          {current.rows.map((row, index) => (
            <tr key={index} className="group align-middle transition-colors hover:bg-brand-50/30">
              {config.columns.map((column) => (
                <td key={column.id} className={cn('border-b border-slate-100 px-2.5 py-1.5', alignClass(column.align))}>
                  <CellEditor
                    column={column}
                    value={row[column.key]}
                    disabled={!canEdit}
                    onChange={(cell) => updateCell(index, column.key, cell)}
                  />
                </td>
              ))}
              {canEdit ? (
                <td className="border-b border-slate-100 px-2 py-1.5 text-right">
                  <RowActions
                    canDuplicate={config.allowDuplicateRows}
                    canRemove={config.allowRemoveRows && !atMin}
                    onDuplicate={() => {
                      const copy = { ...row };
                      for (const column of config.columns) {
                        if (column.autoNumber) delete copy[column.key];
                      }
                      const rows = [...current.rows];
                      rows.splice(index + 1, 0, copy);
                      commit(rows);
                    }}
                    onRemove={() => commit(current.rows.filter((_, rowIndex) => rowIndex !== index))}
                  />
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
        {showSummaries ? (
          <tfoot>
            <SummaryFooter config={config} values={current.summaries} canEdit={canEdit} />
          </tfoot>
        ) : null}
      </table>
    </div>
  );

  return (
    <div className="space-y-2.5">
      {config.helpText ? <p className="text-xs leading-relaxed text-slate-500">{config.helpText}</p> : null}
      <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm">
      {table}
      <ul className="divide-y divide-slate-100 md:hidden">
        {current.rows.map((row, index) => (
          <li key={index} className="space-y-2.5 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Row {index + 1}</div>
            {config.columns.map((column) => (
              <label key={column.id} className="block space-y-1">
                <span className="text-xs font-medium text-slate-600">
                  {column.label}
                  {column.required ? <span className="text-red-500"> *</span> : null}
                </span>
                <CellEditor
                  column={column}
                  value={row[column.key]}
                  disabled={!canEdit}
                  onChange={(cell) => updateCell(index, column.key, cell)}
                />
              </label>
            ))}
            {canEdit ? (
              <RowActions
                canDuplicate={config.allowDuplicateRows}
                canRemove={config.allowRemoveRows && !atMin}
                onDuplicate={() => {
                  const rows = [...current.rows];
                  rows.splice(index + 1, 0, { ...row });
                  commit(rows);
                }}
                onRemove={() => commit(current.rows.filter((_, rowIndex) => rowIndex !== index))}
              />
            ) : null}
          </li>
        ))}
        {showSummaries ? <SummaryCards config={config} values={current.summaries} /> : null}
      </ul>
      {!current.rows.length ? <p className="px-3 py-6 text-center text-sm text-slate-500">No rows yet.</p> : null}
      <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/80 px-3 py-2">
        <span className="text-xs tabular-nums text-slate-500">
          {current.rows.length} {current.rows.length === 1 ? 'row' : 'rows'}
        </span>
        {canEdit && config.allowAddRows ? (
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-brand-200 hover:bg-brand-50 hover:text-brand-800 disabled:opacity-50"
            disabled={atMax}
            onClick={() => commit([...current.rows, blankRow(config)])}
          >
            <PlusIcon />
            Add row
          </button>
        ) : null}
      </div>
      </div>
    </div>
  );
}

function SummaryValues({
  summaries,
  values,
}: {
  summaries: RepeatableTableSummary[];
  values: Record<string, unknown>;
}) {
  return (
    <>
      {summaries.map((summary) => (
        <div key={summary.id}>{formatSummary(summary.outputType, values[summary.key])}</div>
      ))}
    </>
  );
}

function SummaryFooter({
  config,
  values,
  canEdit,
}: {
  config: RepeatableTableConfig;
  values: Record<string, unknown>;
  canEdit: boolean;
}) {
  const groups = groupSummaryDisplayRows(config.summaries, config.columns);
  return (
    <>
      {groups.map((group) => {
        const firstValue = config.columns.findIndex((column) => group.cells[column.key]?.length);
        if (firstValue < 0) {
          return (
            <tr key={group.id} className="bg-slate-50">
              <td className="border-t border-slate-200 px-3 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500" colSpan={Math.max(config.columns.length - 1, 1)}>
                {group.label}
              </td>
              <td className="border-t border-slate-200 px-3 py-3 text-right text-[15px] font-semibold tabular-nums tracking-tight text-slate-900">
                <SummaryValues summaries={group.trailing} values={values} />
              </td>
              {canEdit ? <td className="border-t border-slate-200" /> : null}
            </tr>
          );
        }
        return (
          <tr key={group.id} className="bg-slate-50">
            {firstValue > 0 ? (
              <td className="border-t border-slate-200 px-3 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500" colSpan={firstValue}>
                {group.label}
              </td>
            ) : null}
            {config.columns.slice(firstValue).map((column, index) => (
              <td key={column.id} className={cn('border-t border-slate-200 px-3 py-3 text-[15px] font-semibold tabular-nums tracking-tight text-slate-900', alignClass(column.align))}>
                {firstValue === 0 && index === 0 ? <div className="mb-0.5 font-semibold text-slate-800">{group.label}</div> : null}
                <SummaryValues summaries={group.cells[column.key] ?? []} values={values} />
              </td>
            ))}
            {canEdit ? <td className="border-t border-slate-200" /> : null}
          </tr>
        );
      })}
    </>
  );
}

function SummaryCards({ config, values }: { config: RepeatableTableConfig; values: Record<string, unknown> }) {
  const groups = groupSummaryDisplayRows(config.summaries, config.columns);
  return (
    <>
      {groups.map((group) => {
        const placed = config.columns.flatMap((column) =>
          (group.cells[column.key] ?? []).map((summary) => ({ column, summary })),
        );
        return (
          <li key={group.id} className="space-y-1 bg-slate-50 px-3 py-3 text-sm">
            <div className="font-semibold text-slate-800">{group.label}</div>
            {placed.map(({ column, summary }) => (
              <div key={summary.id} className="flex items-center justify-between gap-3">
                <span className="text-slate-600">{column.label}</span>
                <span className="font-semibold tabular-nums text-slate-900">{formatSummary(summary.outputType, values[summary.key])}</span>
              </div>
            ))}
            {group.trailing.map((summary) => (
              <div key={summary.id} className="text-right font-semibold tabular-nums text-slate-900">
                {formatSummary(summary.outputType, values[summary.key])}
              </div>
            ))}
          </li>
        );
      })}
    </>
  );
}

function RowActions({
  canDuplicate,
  canRemove,
  onDuplicate,
  onRemove,
}: {
  canDuplicate: boolean;
  canRemove: boolean;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex justify-end gap-1">
      {canDuplicate ? (
        <IconButton label="Duplicate row" variant="muted" className="h-8 w-8" onClick={onDuplicate}>
          <DuplicateIcon />
        </IconButton>
      ) : null}
      {canRemove ? (
        <IconButton label="Remove row" variant="muted" className="h-8 w-8 text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-700" onClick={onRemove}>
          <RemoveIcon />
        </IconButton>
      ) : null}
    </div>
  );
}

function PlusIcon() {
  return (
    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path strokeLinecap="round" d="M12 5v14M5 12h14" />
    </svg>
  );
}

function DuplicateIcon() {
  return (
    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path strokeLinecap="round" d="M5 15V5a2 2 0 0 1 2-2h10" />
    </svg>
  );
}

function RemoveIcon() {
  return (
    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2m-8 0 1 12h6l1-12" />
    </svg>
  );
}
