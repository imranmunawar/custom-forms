import { FieldType } from './field-types';

/** Column types that can be placed inside a repeatable table. */
export const TABLE_COLUMN_FIELD_TYPES = [
  'text',
  'textarea',
  'number',
  'email',
  'url',
  'date',
  'time',
  'datetime',
  'dropdown',
  'checkbox',
  'yes_no',
  'currency',
  'percentage',
] as const;

export type TableColumnFieldType = (typeof TABLE_COLUMN_FIELD_TYPES)[number];

export interface RepeatableTableColumn {
  id: string;
  key: string;
  label: string;
  fieldType: TableColumnFieldType;
  required?: boolean;
  readOnly?: boolean;
  defaultValue?: unknown;
  validation?: { min?: number; max?: number; maxLength?: number };
  width?: string;
  align?: 'left' | 'center' | 'right';
  options?: { value: string; label: string; sortOrder: number }[];
  /** Row-level formula. References are column keys, for example `quantity * unit_price`. */
  formulaExpression?: string;
  formulaPrecision?: number;
  autoNumber?: boolean;
}

export interface RepeatableTableSummary {
  id: string;
  key: string;
  label: string;
  formulaExpression: string;
  outputType?: 'number' | 'currency';
  precision?: number;
  /**
   * Column that displays this result.
   * Omitted: a single-column total such as SUM(amount) appears under that column; any other formula appears at the end of the row.
   * Empty string: always show at the end of the row.
   * A column key: show under that column, including for a custom formula.
   */
  columnKey?: string;
}

export interface RepeatableTablePermissions {
  /** When false, respondents cannot add, remove or edit rows. */
  editRows?: boolean;
  /** When false, summary calculations are hidden. */
  viewSummaries?: boolean;
}

export interface RepeatableTableConfig {
  helpText?: string;
  minRows: number;
  maxRows: number | null;
  allowAddRows: boolean;
  allowRemoveRows: boolean;
  allowDuplicateRows: boolean;
  initialRows: number;
  columns: RepeatableTableColumn[];
  summaries: RepeatableTableSummary[];
  permissions?: RepeatableTablePermissions;
}

export interface RepeatableTableValue {
  rows: Record<string, unknown>[];
  summaries: Record<string, unknown>;
}

const NUMERIC_COLUMN_TYPES = new Set<TableColumnFieldType>(['number', 'currency', 'percentage']);

export function isTableColumnFieldType(value: string): value is TableColumnFieldType {
  return (TABLE_COLUMN_FIELD_TYPES as readonly string[]).includes(value);
}

export function defaultRepeatableTableConfig(): RepeatableTableConfig {
  return {
    helpText: 'Add a row for each entry. Totals are calculated automatically.',
    minRows: 0,
    maxRows: null,
    allowAddRows: true,
    allowRemoveRows: true,
    allowDuplicateRows: true,
    initialRows: 1,
    permissions: { editRows: true, viewSummaries: true },
    columns: [
      {
        id: 'col_item_number',
        key: 'item_number',
        label: 'Item number',
        fieldType: 'number',
        autoNumber: true,
        readOnly: true,
        align: 'right',
        width: '6rem',
      },
      {
        id: 'col_item',
        key: 'item',
        label: 'Item',
        fieldType: 'text',
        required: true,
        align: 'left',
      },
      {
        id: 'col_amount',
        key: 'amount',
        label: 'Amount',
        fieldType: 'currency',
        align: 'right',
        width: '9rem',
      },
    ],
    summaries: [
      {
        id: 'sum_grand_total',
        key: 'grand_total',
        label: 'Grand total',
        formulaExpression: 'SUM(amount)',
        outputType: 'currency',
        precision: 2,
        columnKey: 'amount',
      },
    ],
  };
}

/** Rows from the household expense example. Their amounts sum to 140,467. */
export const HOUSEHOLD_EXPENSE_EXAMPLE_ROWS: { item: string; amount: number }[] = [
  { item: 'Home Grocery + Expense', amount: 60000 },
  { item: 'Electricity Bill', amount: 0 },
  { item: 'Gas Bill', amount: 4000 },
  { item: 'Safai', amount: 0 },
  { item: 'Quran', amount: 0 },
  { item: 'Farah', amount: 8000 },
  { item: 'Ahmed Fee', amount: 16550 },
  { item: 'Hateem Fee', amount: 12300 },
  { item: 'Mian Pervaiz Ghari', amount: 22000 },
  { item: 'Petrol', amount: 12000 },
  { item: 'Internet Bill', amount: 3617 },
  { item: 'Fruit', amount: 2000 },
];

export function householdExpensesTableConfig(): RepeatableTableConfig {
  return {
    ...defaultRepeatableTableConfig(),
    helpText: 'Enter each household expense. The grand total updates as you add, edit or remove rows.',
    minRows: 0,
    maxRows: null,
    initialRows: 1,
  };
}

function asColumn(value: unknown): RepeatableTableColumn | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const raw = value as Partial<RepeatableTableColumn>;
  if (typeof raw.key !== 'string' || typeof raw.label !== 'string' || typeof raw.fieldType !== 'string') return undefined;
  if (!isTableColumnFieldType(raw.fieldType)) return undefined;
  return {
    id: typeof raw.id === 'string' ? raw.id : raw.key,
    key: raw.key,
    label: raw.label,
    fieldType: raw.fieldType,
    required: Boolean(raw.required),
    readOnly: Boolean(raw.readOnly || raw.autoNumber || raw.formulaExpression),
    defaultValue: raw.defaultValue,
    validation: raw.validation,
    width: typeof raw.width === 'string' ? raw.width : undefined,
    align: raw.align === 'center' || raw.align === 'right' ? raw.align : 'left',
    options: Array.isArray(raw.options) ? raw.options : undefined,
    formulaExpression: typeof raw.formulaExpression === 'string' ? raw.formulaExpression : undefined,
    formulaPrecision: typeof raw.formulaPrecision === 'number' ? raw.formulaPrecision : undefined,
    autoNumber: Boolean(raw.autoNumber),
  };
}

function asSummary(value: unknown): RepeatableTableSummary | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const raw = value as Partial<RepeatableTableSummary>;
  if (typeof raw.key !== 'string' || typeof raw.label !== 'string' || typeof raw.formulaExpression !== 'string') {
    return undefined;
  }
  return {
    id: typeof raw.id === 'string' ? raw.id : raw.key,
    key: raw.key,
    label: raw.label,
    formulaExpression: raw.formulaExpression,
    outputType: raw.outputType === 'currency' ? 'currency' : 'number',
    precision: typeof raw.precision === 'number' ? raw.precision : undefined,
    columnKey: typeof raw.columnKey === 'string' ? raw.columnKey : undefined,
  };
}

const SIMPLE_COLUMN_TOTAL = /^(?:SUM|AVG|MIN|MAX|COUNT)\(\s*(?:[A-Za-z_][A-Za-z0-9_]*\.)?([A-Za-z_][A-Za-z0-9_]*)\s*\)$/i;

/** Column that should display a summary. Undefined means the end of the row. */
export function summaryDisplayColumn(summary: RepeatableTableSummary, columns: RepeatableTableColumn[]): string | undefined {
  if (summary.columnKey === '') return undefined;
  if (summary.columnKey && columns.some((column) => column.key === summary.columnKey)) return summary.columnKey;
  const match = summary.formulaExpression.trim().match(SIMPLE_COLUMN_TOTAL);
  if (!match) return undefined;
  return columns.some((column) => column.key === match[1]) ? match[1] : undefined;
}

export interface SummaryDisplayRow {
  id: string;
  label: string;
  cells: Record<string, RepeatableTableSummary[]>;
  trailing: RepeatableTableSummary[];
}

/** Summaries that share a label and each target a column are drawn on one footer row. */
export function groupSummaryDisplayRows(summaries: RepeatableTableSummary[], columns: RepeatableTableColumn[]): SummaryDisplayRow[] {
  const rows: SummaryDisplayRow[] = [];
  for (const summary of summaries) {
    const column = summaryDisplayColumn(summary, columns);
    const last = rows[rows.length - 1];
    if (column && last && last.trailing.length === 0 && last.label === summary.label) {
      const existing = last.cells[column] ?? [];
      last.cells[column] = [...existing, summary];
      continue;
    }
    if (column) {
      rows.push({ id: summary.id, label: summary.label, cells: { [column]: [summary] }, trailing: [] });
      continue;
    }
    rows.push({ id: summary.id, label: summary.label, cells: {}, trailing: [summary] });
  }
  return rows;
}

export function parseRepeatableTableConfig(value: unknown): RepeatableTableConfig | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const raw = value as Partial<RepeatableTableConfig>;
  if (!Array.isArray(raw.columns)) return undefined;
  const columns = raw.columns.map(asColumn).filter((col): col is RepeatableTableColumn => Boolean(col));
  if (!columns.length) return undefined;
  const permissions = raw.permissions ?? {};
  return {
    helpText: typeof raw.helpText === 'string' ? raw.helpText : undefined,
    minRows: typeof raw.minRows === 'number' ? raw.minRows : 0,
    maxRows: raw.maxRows == null ? null : Number(raw.maxRows),
    allowAddRows: raw.allowAddRows !== false,
    allowRemoveRows: raw.allowRemoveRows !== false,
    allowDuplicateRows: raw.allowDuplicateRows !== false,
    initialRows: typeof raw.initialRows === 'number' ? raw.initialRows : 1,
    columns,
    summaries: Array.isArray(raw.summaries) ? raw.summaries.map(asSummary).filter((s): s is RepeatableTableSummary => Boolean(s)) : [],
    permissions: {
      editRows: permissions.editRows !== false,
      viewSummaries: permissions.viewSummaries !== false,
    },
  };
}

export function repeatableTableFormulaValues(
  tableKey: string,
  config: RepeatableTableConfig,
  value: unknown,
): Record<string, number | number[] | null> {
  const record = value && typeof value === 'object' && !Array.isArray(value) ? (value as RepeatableTableValue) : undefined;
  const rows = Array.isArray(value) ? value : Array.isArray(record?.rows) ? record.rows : [];
  const out: Record<string, number | number[] | null> = {};
  for (const col of config.columns) {
    if (!NUMERIC_COLUMN_TYPES.has(col.fieldType) && !col.formulaExpression && !col.autoNumber) continue;
    out[`${tableKey}.${col.key}`] = rows.map((row) => {
      const cell = row && typeof row === 'object' ? (row as Record<string, unknown>)[col.key] : null;
      const n = typeof cell === 'number' ? cell : Number(cell);
      return Number.isFinite(n) ? n : 0;
    });
  }
  const summaries = record?.summaries ?? {};
  for (const summary of config.summaries) {
    const raw = summaries[summary.key];
    out[`${tableKey}.${summary.key}`] = typeof raw === 'number' ? raw : raw == null ? null : Number(raw);
  }
  return out;
}

export function isRepeatableTableType(fieldType: FieldType | string): boolean {
  return fieldType === 'repeatable_table';
}
