'use client';

import {
  RepeatableTableColumn,
  RepeatableTableConfig,
  RepeatableTableSummary,
  TABLE_COLUMN_FIELD_TYPES,
  TableColumnFieldType,
} from '@wurqi/shared';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { cn } from '@/lib/cn';

const AGGREGATES = ['SUM', 'AVG', 'MIN', 'MAX', 'COUNT'] as const;
const NUMERIC_COLUMN_TYPES = new Set<TableColumnFieldType>(['number', 'currency', 'percentage']);

function numericColumns(table: RepeatableTableConfig) {
  return table.columns.filter((column) => NUMERIC_COLUMN_TYPES.has(column.fieldType) && !column.autoNumber);
}

function slugKey(label: string, fallback: string) {
  const key = label
    .trim()
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/^([0-9])/, '_$1');
  return key || fallback;
}

function Checkbox({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-xs text-slate-700">
      <input type="checkbox" className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  );
}

export function RepeatableTableSettings({
  table,
  onChange,
}: {
  table: RepeatableTableConfig;
  onChange: (table: RepeatableTableConfig) => void;
}) {
  const [openColumnIds, setOpenColumnIds] = useState<Set<string>>(() => new Set());
  const [openSummaryIds, setOpenSummaryIds] = useState<Set<string>>(() => new Set());
  const toggleColumn = (id: string) => setOpenColumnIds((current) => toggleId(current, id));
  const toggleSummary = (id: string) => setOpenSummaryIds((current) => toggleId(current, id));
  const updateColumn = (id: string, patch: Partial<RepeatableTableColumn>) => {
    onChange({ ...table, columns: table.columns.map((column) => (column.id === id ? { ...column, ...patch } : column)) });
  };
  const updateSummary = (id: string, patch: Partial<RepeatableTableSummary>) => {
    onChange({
      ...table,
      summaries: table.summaries.map((summary) => (summary.id === id ? { ...summary, ...patch } : summary)),
    });
  };

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/40 p-3">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Repeatable table</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          Columns, row limits and calculations are stored with this form version.
        </p>
      </div>
      <Input
        label="Help text"
        value={table.helpText ?? ''}
        onChange={(e) => onChange({ ...table, helpText: e.target.value })}
      />
      <div className="grid grid-cols-3 gap-2">
        <Input
          label="Min rows"
          type="number"
          min={0}
          value={table.minRows}
          onChange={(e) => onChange({ ...table, minRows: Number(e.target.value) })}
        />
        <Input
          label="Max rows"
          type="number"
          min={0}
          placeholder="None"
          value={table.maxRows ?? ''}
          onChange={(e) => onChange({ ...table, maxRows: e.target.value === '' ? null : Number(e.target.value) })}
        />
        <Input
          label="Initial rows"
          type="number"
          min={0}
          value={table.initialRows}
          onChange={(e) => onChange({ ...table, initialRows: Number(e.target.value) })}
        />
      </div>
      <div className="space-y-1.5">
        <Checkbox label="Allow adding rows" checked={table.allowAddRows} onChange={(allowAddRows) => onChange({ ...table, allowAddRows })} />
        <Checkbox label="Allow removing rows" checked={table.allowRemoveRows} onChange={(allowRemoveRows) => onChange({ ...table, allowRemoveRows })} />
        <Checkbox
          label="Allow duplicating rows"
          checked={table.allowDuplicateRows}
          onChange={(allowDuplicateRows) => onChange({ ...table, allowDuplicateRows })}
        />
        <Checkbox
          label="Respondents can edit rows"
          checked={table.permissions?.editRows !== false}
          onChange={(editRows) => onChange({ ...table, permissions: { ...table.permissions, editRows } })}
        />
        <Checkbox
          label="Show summary calculations"
          checked={table.permissions?.viewSummaries !== false}
          onChange={(viewSummaries) => onChange({ ...table, permissions: { ...table.permissions, viewSummaries } })}
        />
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Columns</h4>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => {
              const n = table.columns.length + 1;
              const id = crypto.randomUUID();
              const column: RepeatableTableColumn = {
                id,
                key: `column_${n}`,
                label: `Column ${n}`,
                fieldType: 'text',
                align: 'left',
              };
              setOpenColumnIds((current) => new Set(current).add(id));
              onChange({ ...table, columns: [...table.columns, column] });
            }}
          >
            Add column
          </Button>
        </div>
        {table.columns.map((column, index) => {
          const open = openColumnIds.has(column.id);
          return (
            <div key={column.id} className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <div className="flex items-center gap-2 px-2.5 py-2">
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-1 py-1 text-left hover:bg-slate-50"
                  aria-expanded={open}
                  onClick={() => toggleColumn(column.id)}
                >
                  <ChevronIcon className={cn('shrink-0 text-slate-400 transition', open && 'rotate-90')} />
                  <span className="truncate text-sm font-medium text-slate-900">{column.label}</span>
                  <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium capitalize text-slate-600">
                    {column.fieldType.replace(/_/g, ' ')}
                  </span>
                  <span className="hidden truncate font-mono text-xs text-slate-400 sm:inline">{column.key}</span>
                </button>
                <div className="flex shrink-0 gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={index === 0}
                    onClick={() => {
                      const columns = [...table.columns];
                      [columns[index - 1], columns[index]] = [columns[index], columns[index - 1]];
                      onChange({ ...table, columns });
                    }}
                  >
                    Up
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={index === table.columns.length - 1}
                    onClick={() => {
                      const columns = [...table.columns];
                      [columns[index + 1], columns[index]] = [columns[index], columns[index + 1]];
                      onChange({ ...table, columns });
                    }}
                  >
                    Down
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="danger"
                    onClick={() => onChange({ ...table, columns: table.columns.filter((item) => item.id !== column.id) })}
                  >
                    Remove
                  </Button>
                </div>
              </div>
              {open ? (
                <div className="grid gap-3 border-t border-slate-100 px-3 py-3 sm:grid-cols-2">
                  <Input
                    label="Label"
                    value={column.label}
                    onChange={(e) => updateColumn(column.id, { label: e.target.value, key: column.autoNumber ? column.key : slugKey(e.target.value, column.key) })}
                  />
                  <Input label="Key" value={column.key} onChange={(e) => updateColumn(column.id, { key: e.target.value })} />
                  <Select
                    label="Field type"
                    value={column.fieldType}
                    onChange={(e) => {
                      const fieldType = e.target.value as TableColumnFieldType;
                      const numeric = NUMERIC_COLUMN_TYPES.has(fieldType);
                      updateColumn(column.id, { fieldType, autoNumber: false, align: numeric ? 'right' : column.align });
                    }}
                  >
                    {TABLE_COLUMN_FIELD_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </Select>
                  <Select
                    label="Alignment"
                    value={column.align ?? 'left'}
                    onChange={(e) => updateColumn(column.id, { align: e.target.value as RepeatableTableColumn['align'] })}
                  >
                    <option value="left">Left</option>
                    <option value="center">Centre</option>
                    <option value="right">Right</option>
                  </Select>
                  <div className="flex flex-wrap gap-3 sm:col-span-2">
                    <Checkbox label="Required" checked={Boolean(column.required)} onChange={(required) => updateColumn(column.id, { required })} />
                    <Checkbox label="Read-only" checked={Boolean(column.readOnly)} onChange={(readOnly) => updateColumn(column.id, { readOnly })} />
                    <Checkbox
                      label="Auto number"
                      checked={Boolean(column.autoNumber)}
                      onChange={(autoNumber) => updateColumn(column.id, { autoNumber, readOnly: autoNumber || column.readOnly, fieldType: autoNumber ? 'number' : column.fieldType })}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Input
                      label="Row formula"
                      value={column.formulaExpression ?? ''}
                      placeholder="quantity * unit_price"
                      hint="Leave blank for an entered value. Use other column keys."
                      onChange={(e) =>
                        updateColumn(column.id, {
                          formulaExpression: e.target.value,
                          readOnly: Boolean(e.target.value) || column.autoNumber,
                        })
                      }
                    />
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Summary calculations</h4>
            <p className="mt-1 text-xs text-slate-500">
              Totals that share a label appear on one row, each under its column. A formula can total one column or combine several.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => {
              const totals = numericColumns(table);
              const used = new Set(table.summaries.map((item) => item.columnKey).filter((key): key is string => Boolean(key)));
              const column = totals.find((item) => !used.has(item.key)) ?? totals[0];
              const sharedLabel =
                table.summaries.length > 0 && table.summaries.every((item) => item.label === table.summaries[0].label)
                  ? table.summaries[0].label
                  : 'Grand total';
              const baseKey = column ? `${column.key}_total` : `summary_${table.summaries.length + 1}`;
              let key = baseKey;
              let suffix = 2;
              while (table.summaries.some((item) => item.key === key)) {
                key = `${baseKey}_${suffix}`;
                suffix += 1;
              }
              const id = crypto.randomUUID();
              const summary: RepeatableTableSummary = {
                id,
                key,
                label: sharedLabel,
                formulaExpression: column ? `SUM(${column.key})` : '0',
                outputType: column?.fieldType === 'currency' ? 'currency' : 'number',
                precision: 2,
                columnKey: column?.key,
              };
              setOpenSummaryIds((current) => new Set(current).add(id));
              onChange({ ...table, summaries: [...table.summaries, summary] });
            }}
          >
            Add summary
          </Button>
        </div>
        {table.summaries.map((summary) => {
          const open = openSummaryIds.has(summary.id);
          return (
            <div key={summary.id} className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <div className="flex items-center gap-2 px-2.5 py-2">
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center gap-2 rounded-md px-1 py-1 text-left hover:bg-slate-50"
                  aria-expanded={open}
                  onClick={() => toggleSummary(summary.id)}
                >
                  <ChevronIcon className={cn('shrink-0 text-slate-400 transition', open && 'rotate-90')} />
                  <span className="truncate text-sm font-medium text-slate-900">{summary.label}</span>
                  <span className="hidden truncate font-mono text-xs text-slate-400 sm:inline">{summary.formulaExpression}</span>
                  <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium capitalize text-slate-600">
                    {summary.outputType ?? 'number'}
                  </span>
                </button>
                <Button
                  type="button"
                  size="sm"
                  variant="danger"
                  onClick={() => onChange({ ...table, summaries: table.summaries.filter((item) => item.id !== summary.id) })}
                >
                  Remove
                </Button>
              </div>
              {open ? (
                <div className="grid gap-3 border-t border-slate-100 px-3 py-3 sm:grid-cols-2">
                  <Input label="Label" value={summary.label} onChange={(e) => updateSummary(summary.id, { label: e.target.value })} />
                  <Input label="Key" value={summary.key} onChange={(e) => updateSummary(summary.id, { key: e.target.value })} />
                  <Select
                    label="Show under column"
                    value={summary.columnKey === undefined ? '__auto__' : summary.columnKey === '' ? '__end__' : summary.columnKey}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value === '__auto__') updateSummary(summary.id, { columnKey: undefined });
                      else if (value === '__end__') updateSummary(summary.id, { columnKey: '' });
                      else updateSummary(summary.id, { columnKey: value });
                    }}
                  >
                    <option value="__auto__">Automatic</option>
                    <option value="__end__">End of row</option>
                    {table.columns.map((column) => (
                      <option key={column.key} value={column.key}>
                        {column.label}
                      </option>
                    ))}
                  </Select>
                  <Select
                    label="Output"
                    value={summary.outputType ?? 'number'}
                    onChange={(e) => updateSummary(summary.id, { outputType: e.target.value as 'number' | 'currency' })}
                  >
                    <option value="number">Number</option>
                    <option value="currency">Currency</option>
                  </Select>
                  <Select
                    label="Apply to column"
                    value={appliedColumnKey(summary, table)}
                    onChange={(e) => {
                      const column = numericColumns(table).find((item) => item.key === e.target.value);
                      if (!column) return;
                      updateSummary(summary.id, {
                        columnKey: column.key,
                        formulaExpression: formulaForColumn(summary.formulaExpression, column.key),
                        outputType: column.fieldType === 'currency' ? 'currency' : summary.outputType ?? 'number',
                      });
                    }}
                  >
                    {numericColumns(table).length === 0 ? <option value="">No numeric columns yet</option> : null}
                    {table.columns
                      .filter((column) => !column.autoNumber)
                      .map((column) => {
                        const numeric = NUMERIC_COLUMN_TYPES.has(column.fieldType);
                        return (
                          <option key={column.key} value={column.key} disabled={!numeric}>
                            {numeric ? column.label : `${column.label} — set field type to number or currency`}
                          </option>
                        );
                      })}
                  </Select>
                  <Select
                    label="Function"
                    value=""
                    onChange={(e) => {
                      const fn = e.target.value;
                      const column = numericColumns(table).find((item) => item.key === appliedColumnKey(summary, table));
                      if (!fn || !column) return;
                      const expr = fn === 'ROUND' ? `ROUND(${column.key}, 2)` : fn === 'ABS' ? `ABS(${column.key})` : `${fn}(${column.key})`;
                      updateSummary(summary.id, {
                        formulaExpression: expr,
                        columnKey: column.key,
                        outputType: column.fieldType === 'currency' ? 'currency' : summary.outputType ?? 'number',
                      });
                    }}
                  >
                    <option value="">Insert function…</option>
                    {AGGREGATES.map((fn) => (
                      <option key={fn} value={fn}>
                        {fn}
                      </option>
                    ))}
                    <option value="ROUND">ROUND</option>
                    <option value="ABS">ABS</option>
                  </Select>
                  <div className="sm:col-span-2">
                    <Input
                      label="Formula"
                      value={summary.formulaExpression}
                      onChange={(e) => updateSummary(summary.id, { formulaExpression: e.target.value })}
                      hint="Choose any number or currency column, then a function. Each new numeric column can be totalled the same way. Any formula is allowed, for example SUM(amount) - SUM(credit)."
                    />
                  </div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function appliedColumnKey(summary: RepeatableTableSummary, table: RepeatableTableConfig) {
  const totals = numericColumns(table);
  if (summary.columnKey && totals.some((column) => column.key === summary.columnKey)) return summary.columnKey;
  return totals[0]?.key ?? '';
}

function formulaForColumn(formula: string, columnKey: string) {
  const aggregate = formula.trim().match(/^(SUM|AVG|MIN|MAX|COUNT|ABS)\(\s*[A-Za-z_][A-Za-z0-9_]*\s*\)$/i);
  if (aggregate) return `${aggregate[1].toUpperCase()}(${columnKey})`;
  const round = formula.trim().match(/^ROUND\(\s*[A-Za-z_][A-Za-z0-9_]*\s*,\s*(\d+)\s*\)$/i);
  if (round) return `ROUND(${columnKey}, ${round[1]})`;
  return formula.trim() ? formula : `SUM(${columnKey})`;
}

function toggleId(current: Set<string>, id: string) {
  const next = new Set(current);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg className={cn('h-4 w-4', className)} viewBox="0 0 20 20" fill="currentColor" aria-hidden>
      <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 0 1 .02-1.06L11.168 10 7.23 6.29a.75.75 0 1 1 1.04-1.08l4.5 4.25a.75.75 0 0 1 0 1.08l-4.5 4.25a.75.75 0 0 1-1.06-.02Z" clipRule="evenodd" />
    </svg>
  );
}
