'use client';

import { useMemo, useState } from 'react';
import {
  FieldPlacementSchema,
  FormVersionSchema,
  listFormulaOperands,
  buildFormulaAllowedKeys,
} from '@wurqi/shared';
import { apiFetch } from '@/lib/api';
import { evaluateFormula } from '@wurqi/formula-engine';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';

const NUMERIC_TYPES = new Set(['number', 'currency', 'percentage', 'rating', 'number_lines', 'yes_no', 'toggle']);

const FUNCTION_DEFS = [
  { name: 'SUM', hint: 'Sum values or a table column', sample: 'SUM(cost_lines)' },
  { name: 'AVG', hint: 'Average', sample: 'AVG(a, b, c)' },
  { name: 'MIN', hint: 'Minimum', sample: 'MIN(a, b)' },
  { name: 'MAX', hint: 'Maximum', sample: 'MAX(a, b)' },
  { name: 'COUNT', hint: 'Number of entries', sample: 'COUNT(amount)' },
  { name: 'IF', hint: 'Conditional', sample: 'IF(score >= 50, 1, 0)' },
  { name: 'ROUND', hint: 'Round', sample: 'ROUND(total, 2)' },
  { name: 'ABS', hint: 'Absolute value', sample: 'ABS(delta)' },
] as const;

const TABLE_FUNCTIONS = ['SUM', 'AVG', 'MIN', 'MAX', 'COUNT', 'ROUND', 'ABS', 'IF'] as const;

export function FormulaBuilderModal({
  schema,
  placement,
  onClose,
  onSave,
}: {
  schema: FormVersionSchema;
  placement: FieldPlacementSchema;
  onClose: () => void;
  onSave: (expression: string, precision?: number) => void;
}) {
  const operands = useMemo(() => listFormulaOperands(schema, placement.id), [schema, placement.id]);
  const allowedRefs = useMemo(() => buildFormulaAllowedKeys(schema.fields), [schema.fields]);
  const numericOperands = useMemo(
    () => operands.filter((o) => NUMERIC_TYPES.has(o.fieldType) || o.fieldType === 'formula'),
    [operands],
  );

  const [expression, setExpression] = useState(placement.formulaExpression ?? '');
  const [precision, setPrecision] = useState<string>(
    placement.formulaPrecision !== undefined ? String(placement.formulaPrecision) : '',
  );
  const [sample, setSample] = useState<Record<string, string>>({});
  const [avgSelection, setAvgSelection] = useState<Set<string>>(new Set());
  const [tableFn, setTableFn] = useState<(typeof TABLE_FUNCTIONS)[number]>('SUM');
  const [tableRef, setTableRef] = useState('');
  const tableOperands = useMemo(() => operands.filter((op) => op.ref.includes('.')), [operands]);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  const insertRef = (ref: string) => {
    setExpression((x) => (x ? `${x} ${ref}` : ref));
  };

  const buildAverageExpression = () => {
    const keys = [...avgSelection];
    if (!keys.length) return;
    setExpression(`AVG(${keys.join(', ')})`);
  };

  const buildSumExpression = () => {
    const keys = [...avgSelection];
    if (!keys.length) return;
    setExpression(`SUM(${keys.join(', ')})`);
  };

  const test = async () => {
    setError(null);
    setTesting(true);
    try {
      const sampleValues: Record<string, unknown> = {};
      for (const op of operands) {
        const raw = sample[op.ref];
        if (op.fieldType === 'number_lines' || op.ref.includes('.')) {
          sampleValues[op.ref] = raw
            ? raw.split(/[\n,]/).map((l) => Number(l.trim())).filter((n) => !Number.isNaN(n))
            : [];
        } else {
          sampleValues[op.ref] = raw === undefined || raw === '' ? 0 : Number(raw);
        }
      }
      const prec = precision.trim() ? Number(precision) : undefined;
      try {
        const local = evaluateFormula(expression, sampleValues as Record<string, number | string | boolean | null | number[]>, {
          allowedFieldKeys: new Set(allowedRefs),
          precision: prec,
        });
        setResult(String(local));
      } catch {
        const { result: r } = await apiFetch<{ result: unknown }>('/formulas/test', {
          method: 'POST',
          body: JSON.stringify({ expression, allowedFieldKeys: allowedRefs, sampleValues }),
        });
        setResult(String(r));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Validation failed');
      setResult(null);
    } finally {
      setTesting(false);
    }
  };

  const apply = () => {
    const prec = precision.trim() ? Number(precision) : undefined;
    onSave(expression, Number.isFinite(prec) ? prec : undefined);
  };

  return (
    <Modal
      title="Formula builder"
      description={`Uses fields placed on this form only (${operands.length} available).`}
      size="lg"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={apply}>Apply formula</Button>
        </>
      }
    >
      <div className="rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-2.5 text-xs leading-relaxed text-slate-600">
        Pick fields or repeatable-table columns. Aggregates such as{' '}
        <span className="font-mono">SUM(expenses.amount)</span> run across every row. Row formulas such as{' '}
        <span className="font-mono">quantity * unit_price</span> are configured on the table column.
      </div>

      <Textarea
        className="mt-4"
        label="Expression"
        rows={3}
        value={expression}
        onChange={(e) => setExpression(e.target.value)}
        placeholder="SUM(project_costs)"
      />

      <Input
        className="mt-3"
        label="Decimal places (optional)"
        type="number"
        min={0}
        max={10}
        value={precision}
        onChange={(e) => setPrecision(e.target.value)}
        reserveHintSpace
      />

      <div className="mt-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Functions</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {FUNCTION_DEFS.map((fn) => (
            <button
              key={fn.name}
              type="button"
              title={fn.hint}
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono text-xs font-medium text-slate-700 shadow-sm transition hover:border-brand-300 hover:bg-brand-50"
              onClick={() => setExpression((x) => (x.trim() ? `${x} ${fn.name}()` : fn.sample))}
            >
              {fn.name}
            </button>
          ))}
        </div>
      </div>

      {tableOperands.length ? (
        <div className="mt-5 rounded-xl border border-slate-200 bg-white p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Table column calculation</p>
          <p className="mt-1 text-xs text-slate-500">Choose a function and column. You can still edit the expression.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-[8rem_1fr_auto]">
            <select
              className="rounded-lg border border-slate-200 px-2 py-2 text-sm"
              value={tableFn}
              onChange={(e) => setTableFn(e.target.value as (typeof TABLE_FUNCTIONS)[number])}
              aria-label="Aggregate function"
            >
              {TABLE_FUNCTIONS.map((fn) => (
                <option key={fn} value={fn}>
                  {fn}
                </option>
              ))}
            </select>
            <select
              className="rounded-lg border border-slate-200 px-2 py-2 text-sm"
              value={tableRef}
              onChange={(e) => setTableRef(e.target.value)}
              aria-label="Table column"
            >
              <option value="">Select a column…</option>
              {tableOperands.map((op) => (
                <option key={op.placementId} value={op.ref}>
                  {op.label} ({op.ref})
                </option>
              ))}
            </select>
            <button
              type="button"
              className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-40"
              disabled={!tableRef}
              onClick={() => {
                if (tableFn === 'ROUND') setExpression(`ROUND(${tableRef}, 2)`);
                else if (tableFn === 'ABS') setExpression(`ABS(${tableRef})`);
                else if (tableFn === 'IF') setExpression(`IF(${tableRef} > 10000, ${tableRef} * 0.10, 0)`);
                else setExpression(`${tableFn}(${tableRef})`);
              }}
            >
              Insert
            </button>
          </div>
        </div>
      ) : null}

      <div className="mt-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Fields on this form</p>
        {operands.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">Add fields to the canvas first.</p>
        ) : (
          <ul className="mt-2 max-h-48 space-y-1.5 overflow-y-auto">
            {operands.map((op) => (
              <li key={op.placementId}>
                <button
                  type="button"
                  className="flex w-full items-start justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs transition hover:border-brand-200 hover:bg-brand-50/50"
                  onClick={() => insertRef(op.ref)}
                >
                  <span>
                    <span className="font-medium text-slate-800">{op.label}</span>
                    {op.sectionTitle ? (
                      <span className="mt-0.5 block text-slate-500">{op.sectionTitle}</span>
                    ) : null}
                  </span>
                  <span className="shrink-0 font-mono text-brand-800">{op.ref}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50/40 p-4">
        <p className="text-xs font-semibold text-indigo-900">Quick SUM / AVG</p>
        <ul className="mt-3 max-h-32 space-y-1 overflow-y-auto">
          {numericOperands.map((op) => (
            <li key={op.placementId}>
              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600"
                  checked={avgSelection.has(op.ref)}
                  onChange={(e) => {
                    setAvgSelection((prev) => {
                      const next = new Set(prev);
                      if (e.target.checked) next.add(op.ref);
                      else next.delete(op.ref);
                      return next;
                    });
                  }}
                />
                <span className="font-medium">{op.label}</span>
                <span className="font-mono text-slate-500">{op.ref}</span>
              </label>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" disabled={avgSelection.size === 0} onClick={buildSumExpression}>
            Insert SUM
          </Button>
          <Button variant="secondary" size="sm" disabled={avgSelection.size === 0} onClick={buildAverageExpression}>
            Insert AVG
          </Button>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        <p className="text-xs font-medium text-slate-600">Sample values for testing</p>
        {operands.map((op) => (
          <div key={op.placementId} className="grid grid-cols-[minmax(0,7rem)_1fr] items-start gap-2">
            <span className="truncate pt-2 font-mono text-[10px] text-slate-500">{op.ref}</span>
            {op.fieldType === 'number_lines' ? (
              <textarea
                className={cn(
                  'min-h-[4rem] rounded-lg border border-slate-200 px-2 py-1.5 font-mono text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20',
                )}
                placeholder={'100\n250\n75'}
                value={sample[op.ref] ?? ''}
                onChange={(e) => setSample({ ...sample, [op.ref]: e.target.value })}
              />
            ) : (
              <input
                className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
                value={sample[op.ref] ?? ''}
                onChange={(e) => setSample({ ...sample, [op.ref]: e.target.value })}
                inputMode="decimal"
              />
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button variant="secondary" size="sm" disabled={testing || !expression.trim()} onClick={() => void test()}>
          {testing ? 'Testing…' : 'Test formula'}
        </Button>
        {result !== null ? <p className="text-sm font-medium text-emerald-700">Result: {result}</p> : null}
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
      </div>
    </Modal>
  );
}