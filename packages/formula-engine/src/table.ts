import { evaluateAst } from './evaluator';
import { detectCircularDependencies, parseFormula } from './parser';
import { FormulaError, FormulaValue } from './types';

export interface RepeatableColumnSpec {
  key: string;
  fieldType: string;
  required?: boolean;
  defaultValue?: unknown;
  formulaExpression?: string;
  formulaPrecision?: number;
  autoNumber?: boolean;
  options?: { value: string }[];
  validation?: { min?: number; max?: number; maxLength?: number };
}

export interface RepeatableSummarySpec {
  key: string;
  formulaExpression: string;
  precision?: number;
}

export interface RepeatableTableSpec {
  tableKey: string;
  required?: boolean;
  minRows?: number;
  maxRows?: number | null;
  allowAddRows?: boolean;
  allowRemoveRows?: boolean;
  initialRows?: number;
  columns: RepeatableColumnSpec[];
  summaries: RepeatableSummarySpec[];
}

export interface RepeatableTableResult {
  rows: Record<string, unknown>[];
  summaries: Record<string, FormulaValue>;
}

const NUMERIC_TYPES = new Set(['number', 'currency', 'percentage', 'formula']);
const KEY = /^[A-Za-z_][A-Za-z0-9_]*$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function columnKeys(spec: RepeatableTableSpec): string[] {
  return spec.columns.map((c) => c.key);
}

function qualified(spec: RepeatableTableSpec, key: string): string {
  return `${spec.tableKey}.${key}`;
}

function allowedColumnKeys(spec: RepeatableTableSpec): Set<string> {
  const keys = new Set<string>();
  for (const key of columnKeys(spec)) {
    keys.add(key);
    keys.add(qualified(spec, key));
  }
  return keys;
}

function sameNumber(submitted: unknown, computed: FormulaValue): boolean {
  if (typeof computed !== 'number') return submitted === computed;
  const n = typeof submitted === 'number' ? submitted : typeof submitted === 'string' ? Number(submitted) : NaN;
  return Number.isFinite(n) && Math.abs(n - computed) < 1e-6;
}

function blankRow(spec: RepeatableTableSpec): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  for (const col of spec.columns) {
    if (col.autoNumber || col.formulaExpression) continue;
    if (col.defaultValue !== undefined) row[col.key] = col.defaultValue;
  }
  return row;
}

function extractInput(raw: unknown): { rows: Record<string, unknown>[]; summaries?: Record<string, unknown> } {
  if (raw == null) return { rows: [] };
  if (Array.isArray(raw)) {
    if (!raw.every(isRecord)) throw new FormulaError('Each table row must be an object', 'TYPE_ERROR');
    return { rows: raw };
  }
  if (isRecord(raw) && Array.isArray(raw.rows)) {
    if (!raw.rows.every(isRecord)) throw new FormulaError('Each table row must be an object', 'TYPE_ERROR');
    return {
      rows: raw.rows,
      summaries: isRecord(raw.summaries) ? raw.summaries : undefined,
    };
  }
  throw new FormulaError('Repeatable table value must be a list of rows', 'TYPE_ERROR');
}

function coerceCell(col: RepeatableColumnSpec, value: unknown, strict: boolean, where: string): unknown {
  if (col.autoNumber || col.formulaExpression) return value;
  if (value === undefined || value === null || value === '') {
    if (col.required && strict) throw new FormulaError(`${where} is required`, 'TYPE_ERROR');
    return col.fieldType === 'checkbox' || col.fieldType === 'yes_no' ? false : null;
  }
  if (NUMERIC_TYPES.has(col.fieldType)) {
    const n = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(n)) throw new FormulaError(`${where} must be a number`, 'TYPE_ERROR');
    if (col.validation?.min !== undefined && n < col.validation.min) {
      throw new FormulaError(`${where} is below the minimum`, 'TYPE_ERROR');
    }
    if (col.validation?.max !== undefined && n > col.validation.max) {
      throw new FormulaError(`${where} is above the maximum`, 'TYPE_ERROR');
    }
    return n;
  }
  if (col.fieldType === 'checkbox' || col.fieldType === 'yes_no') return Boolean(value);
  const text = typeof value === 'string' ? value : String(value);
  if (col.validation?.maxLength !== undefined && text.length > col.validation.maxLength) {
    throw new FormulaError(`${where} exceeds the maximum length`, 'TYPE_ERROR');
  }
  if (col.fieldType === 'dropdown' && col.options?.length && !col.options.some((o) => o.value === text)) {
    throw new FormulaError(`${where} is not an allowed option`, 'TYPE_ERROR');
  }
  if (col.fieldType === 'email' && text && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
    throw new FormulaError(`${where} must be an email address`, 'TYPE_ERROR');
  }
  return text;
}

function evalExpr(
  expression: string,
  values: Record<string, FormulaValue>,
  allowed: Set<string>,
  precision?: number,
): FormulaValue {
  const { ast } = parseFormula(expression, { allowedFieldKeys: allowed });
  return evaluateAst(ast, { values, precision });
}

function orderFormulas(keys: string[], depsOf: (key: string) => string[]): string[] {
  const graph: Record<string, { dependencies: string[] }> = {};
  for (const key of keys) graph[key] = { dependencies: depsOf(key) };
  const cycle = detectCircularDependencies(graph);
  if (cycle) throw new FormulaError(`Circular formula dependency: ${cycle.join(' -> ')}`, 'CIRCULAR');

  const sorted: string[] = [];
  const visited = new Set<string>();
  const visit = (key: string) => {
    if (visited.has(key)) return;
    visited.add(key);
    for (const dep of graph[key]?.dependencies ?? []) {
      if (graph[dep]) visit(dep);
    }
    sorted.push(key);
  };
  keys.forEach(visit);
  return sorted;
}

function rowValues(spec: RepeatableTableSpec, row: Record<string, unknown>): Record<string, FormulaValue> {
  const values: Record<string, FormulaValue> = {};
  for (const col of spec.columns) {
    const raw = row[col.key];
    let formulaValue: FormulaValue = null;
    if (typeof raw === 'number' || typeof raw === 'boolean' || raw === null) formulaValue = raw as FormulaValue;
    else if (typeof raw === 'string' && raw !== '') {
      if (NUMERIC_TYPES.has(col.fieldType) || col.formulaExpression) {
        const n = Number(raw);
        formulaValue = Number.isFinite(n) ? n : raw;
      } else formulaValue = raw;
    }
    values[col.key] = formulaValue;
    values[qualified(spec, col.key)] = formulaValue;
  }
  return values;
}

function columnVector(spec: RepeatableTableSpec, rows: Record<string, unknown>[], key: string): number[] {
  const col = spec.columns.find((c) => c.key === key);
  return rows.map((row, index) => {
    const raw = row[key];
    if (raw === null || raw === undefined || raw === '') return 0;
    if (typeof raw === 'number') return raw;
    if (typeof raw === 'boolean') return raw ? 1 : 0;
    const n = Number(raw);
    if (!Number.isFinite(n)) {
      throw new FormulaError(`Row ${index + 1} column ${col?.key ?? key} is not numeric`, 'TYPE_ERROR');
    }
    return n;
  });
}

export function validateRepeatableTableSpec(spec: RepeatableTableSpec): void {
  if (!spec.tableKey || !KEY.test(spec.tableKey)) {
    throw new FormulaError('Table key must be a formula identifier', 'SYNTAX');
  }
  if (!spec.columns.length) throw new FormulaError('A repeatable table needs at least one column', 'SYNTAX');
  const seen = new Set<string>();
  for (const col of spec.columns) {
    if (!KEY.test(col.key)) throw new FormulaError(`Invalid column key: ${col.key}`, 'SYNTAX');
    if (seen.has(col.key)) throw new FormulaError(`Duplicate column key: ${col.key}`, 'SYNTAX');
    seen.add(col.key);
  }
  const summarySeen = new Set<string>();
  for (const summary of spec.summaries) {
    if (!KEY.test(summary.key)) throw new FormulaError(`Invalid summary key: ${summary.key}`, 'SYNTAX');
    if (summarySeen.has(summary.key) || seen.has(summary.key)) {
      throw new FormulaError(`Duplicate summary key: ${summary.key}`, 'SYNTAX');
    }
    summarySeen.add(summary.key);
    if (!summary.formulaExpression.trim()) throw new FormulaError(`Summary ${summary.key} needs a formula`, 'SYNTAX');
  }

  const columnAllowed = allowedColumnKeys(spec);
  const calculated = spec.columns.filter((c) => c.formulaExpression?.trim());
  for (const col of calculated) {
    parseFormula(col.formulaExpression!, { allowedFieldKeys: columnAllowed });
  }
  orderFormulas(
    calculated.map((c) => c.key),
    (key) => {
      const col = calculated.find((c) => c.key === key)!;
      return parseFormula(col.formulaExpression!, { allowedFieldKeys: columnAllowed }).dependencies.filter((d) =>
        calculated.some((c) => c.key === d || qualified(spec, c.key) === d),
      );
    },
  );

  const summaryAllowed = new Set(columnAllowed);
  for (const summary of spec.summaries) summaryAllowed.add(summary.key);
  for (const summary of spec.summaries) {
    parseFormula(summary.formulaExpression, { allowedFieldKeys: summaryAllowed });
  }
  orderFormulas(
    spec.summaries.map((s) => s.key),
    (key) => {
      const summary = spec.summaries.find((s) => s.key === key)!;
      return parseFormula(summary.formulaExpression, { allowedFieldKeys: summaryAllowed }).dependencies.filter((d) =>
        spec.summaries.some((s) => s.key === d),
      );
    },
  );
}

export function evaluateRepeatableTable(
  spec: RepeatableTableSpec,
  raw: unknown,
  options: { strict?: boolean; verifySubmitted?: boolean } = {},
): RepeatableTableResult {
  const strict = options.strict !== false;
  if (strict) validateRepeatableTableSpec(spec);

  const extracted = extractInput(raw);
  const minRows = spec.minRows ?? 0;
  const maxRows = spec.maxRows ?? null;
  const initialRows = spec.initialRows ?? Math.max(minRows, 0);
  let rows = extracted.rows.map((row) => ({ ...row }));

  if (raw == null) {
    while (rows.length < initialRows) rows.push(blankRow(spec));
  }

  if (rows.length < minRows) {
    if (strict) throw new FormulaError(`At least ${minRows} row(s) are required`, 'TYPE_ERROR');
    while (rows.length < minRows) rows.push(blankRow(spec));
  }
  if (spec.required && rows.length === 0 && strict) {
    throw new FormulaError('At least one row is required', 'TYPE_ERROR');
  }
  if (maxRows != null && rows.length > maxRows) {
    if (strict) throw new FormulaError(`At most ${maxRows} row(s) are allowed`, 'TYPE_ERROR');
    rows = rows.slice(0, maxRows);
  }
  if (strict && spec.allowAddRows === false && rows.length > Math.max(initialRows, minRows)) {
    throw new FormulaError('Adding rows is not allowed', 'TYPE_ERROR');
  }
  if (strict && spec.allowRemoveRows === false && rows.length < Math.max(initialRows, minRows)) {
    throw new FormulaError('Removing rows is not allowed', 'TYPE_ERROR');
  }

  rows = rows.map((row, index) => {
    const next: Record<string, unknown> = {};
    for (const col of spec.columns) {
      if (col.autoNumber) {
        if (
          options.verifySubmitted &&
          row[col.key] !== undefined &&
          row[col.key] !== null &&
          row[col.key] !== '' &&
          !sameNumber(row[col.key], index + 1)
        ) {
          throw new FormulaError(`Row number for ${col.key} does not match the server result`, 'TYPE_ERROR');
        }
        next[col.key] = index + 1;
        continue;
      }
      if (col.formulaExpression) continue;
      const incoming = row[col.key] !== undefined ? row[col.key] : col.defaultValue;
      try {
        next[col.key] = coerceCell(col, incoming, strict, `Row ${index + 1} ${col.key}`);
      } catch (error) {
        if (strict) throw error;
        next[col.key] = null;
      }
    }
    return next;
  });

  const columnAllowed = allowedColumnKeys(spec);
  const calculated = spec.columns.filter((c) => c.formulaExpression?.trim());
  let calculatedOrder: string[] = [];
  try {
    calculatedOrder = orderFormulas(
      calculated.map((c) => c.key),
      (key) => {
        const col = calculated.find((c) => c.key === key)!;
        return parseFormula(col.formulaExpression!, { allowedFieldKeys: columnAllowed }).dependencies.filter((d) =>
          calculated.some((c) => c.key === d || qualified(spec, c.key) === d),
        );
      },
    );
  } catch (error) {
    if (strict) throw error;
  }

  rows.forEach((row, index) => {
    for (const key of calculatedOrder) {
      const col = calculated.find((c) => c.key === key)!;
      const submitted = extracted.rows[index]?.[key];
      try {
        const result = evalExpr(col.formulaExpression!, rowValues(spec, row), columnAllowed, col.formulaPrecision);
        if (options.verifySubmitted && submitted !== undefined && submitted !== null && submitted !== '') {
          if (!sameNumber(submitted, result)) {
            throw new FormulaError(`Calculated value for ${key} does not match the server result`, 'TYPE_ERROR');
          }
        }
        row[key] = result;
      } catch (error) {
        if (strict) throw error;
        row[key] = null;
      }
    }
  });

  const summaryValues: Record<string, FormulaValue> = {};
  for (const key of columnKeys(spec)) {
    const col = spec.columns.find((c) => c.key === key)!;
    if (!NUMERIC_TYPES.has(col.fieldType) && !col.formulaExpression && !col.autoNumber) continue;
    try {
      const vector = columnVector(spec, rows, key);
      summaryValues[key] = vector;
      summaryValues[qualified(spec, key)] = vector;
    } catch (error) {
      if (strict) throw error;
      summaryValues[key] = [];
      summaryValues[qualified(spec, key)] = [];
    }
  }

  const summaryAllowed = new Set([...columnAllowed, ...spec.summaries.map((s) => s.key)]);
  let summaryOrder: string[] = [];
  try {
    summaryOrder = orderFormulas(
      spec.summaries.map((s) => s.key),
      (key) => {
        const summary = spec.summaries.find((s) => s.key === key)!;
        return parseFormula(summary.formulaExpression, { allowedFieldKeys: summaryAllowed }).dependencies.filter((d) =>
          spec.summaries.some((s) => s.key === d),
        );
      },
    );
  } catch (error) {
    if (strict) throw error;
  }

  const summaries: Record<string, FormulaValue> = {};
  for (const key of summaryOrder) {
    const summary = spec.summaries.find((s) => s.key === key)!;
    try {
      const result = evalExpr(summary.formulaExpression, summaryValues, summaryAllowed, summary.precision);
      const submitted = extracted.summaries?.[key];
      if (options.verifySubmitted && submitted !== undefined && submitted !== null && submitted !== '') {
        if (!sameNumber(submitted, result)) {
          throw new FormulaError(`Summary ${key} does not match the server result`, 'TYPE_ERROR');
        }
      }
      summaries[key] = result;
      summaryValues[key] = result;
      summaryValues[qualified(spec, key)] = result;
    } catch (error) {
      if (strict) throw error;
      summaries[key] = null;
    }
  }

  return { rows, summaries };
}
