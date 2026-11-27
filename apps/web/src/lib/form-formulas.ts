import { evaluateFormula, evaluateRepeatableTable, parseFormula, type FormulaValue, type RepeatableTableSpec } from '@wurqi/formula-engine';
import {
  buildFormulaAllowedKeys,
  buildPlacementRefById,
  FieldPlacementSchema,
  FormVersionSchema,
  formulaValuesFromPlacements,
  isCalculatedFieldType,
  isRepeatableTableType,
  FieldType,
  RepeatableTableConfig,
} from '@wurqi/shared';

function tableSpec(tableKey: string, table: RepeatableTableConfig, required?: boolean): RepeatableTableSpec {
  return {
    tableKey,
    required,
    minRows: table.minRows,
    maxRows: table.maxRows,
    allowAddRows: table.permissions?.editRows === false ? false : table.allowAddRows,
    allowRemoveRows: table.permissions?.editRows === false ? false : table.allowRemoveRows,
    initialRows: table.initialRows,
    columns: table.columns.map((column) => ({
      key: column.key,
      fieldType: column.fieldType,
      required: column.required,
      defaultValue: column.defaultValue,
      formulaExpression: column.formulaExpression,
      formulaPrecision: column.formulaPrecision,
      autoNumber: column.autoNumber,
      options: column.options,
      validation: column.validation,
    })),
    summaries: table.summaries.map((summary) => ({
      key: summary.key,
      formulaExpression: summary.formulaExpression,
      precision: summary.precision,
    })),
  };
}

function coerceFormValues(values: Record<string, unknown>): Record<string, FormulaValue> {
  const out: Record<string, FormulaValue> = {};
  for (const [k, v] of Object.entries(values)) {
    if (Array.isArray(v)) {
      out[k] = v.map((x) => (typeof x === 'number' ? x : Number(x))).filter((n) => !Number.isNaN(n));
    } else if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean' || v === null) {
      out[k] = v;
    } else if (v === undefined) {
      out[k] = null;
    } else {
      out[k] = null;
    }
  }
  return out;
}

function orderFormulaFields(schema: FormVersionSchema): FieldPlacementSchema[] {
  const fields = schema.fields.filter((f) => f.formulaExpression?.trim());
  if (!fields.length) return [];
  const refById = buildPlacementRefById(schema.fields);
  const allowed = new Set(buildFormulaAllowedKeys(schema.fields));
  const byRef = new Map<string, FieldPlacementSchema>();
  for (const f of fields) {
    byRef.set(refById.get(f.id)!, f);
  }
  const deps = new Map<string, string[]>();

  for (const f of fields) {
    const ref = refById.get(f.id)!;
    try {
      deps.set(
        ref,
        parseFormula(f.formulaExpression!, { allowedFieldKeys: allowed }).dependencies.filter((d) => byRef.has(d)),
      );
    } catch {
      deps.set(ref, []);
    }
  }

  const sorted: string[] = [];
  const visited = new Set<string>();
  const stack = new Set<string>();

  const visit = (ref: string) => {
    if (visited.has(ref)) return;
    if (stack.has(ref)) return;
    stack.add(ref);
    for (const d of deps.get(ref) ?? []) visit(d);
    stack.delete(ref);
    visited.add(ref);
    sorted.push(ref);
  };

  for (const f of fields) visit(refById.get(f.id)!);
  return sorted.map((ref) => byRef.get(ref)!).filter(Boolean);
}

/** Recalculate all placement formulas from current form values (client-side). */
export function evaluateAllFormulas(
  schema: FormVersionSchema,
  values: Record<string, unknown>,
): Record<string, unknown> {
  const merged = { ...values };
  const refById = buildPlacementRefById(schema.fields);
  for (const field of schema.fields) {
    if (!isRepeatableTableType(field.fieldType) || !field.table) continue;
    const raw = merged[field.id] ?? field.defaultValue ?? null;
    const ref = refById.get(field.id) ?? field.fieldKey;
    try {
      const result = evaluateRepeatableTable(tableSpec(ref, field.table, field.required), raw, {
        strict: false,
        verifySubmitted: false,
      });
      merged[field.id] = { rows: result.rows, summaries: result.summaries };
    } catch {
      // Keep the respondent's rows until the inputs can be calculated.
    }
  }
  const keys = new Set(buildFormulaAllowedKeys(schema.fields));
  const formulaInput = coerceFormValues(formulaValuesFromPlacements(schema.fields, merged));

  for (const field of orderFormulaFields(schema)) {
    if (!field.formulaExpression?.trim()) continue;
    try {
      const result = evaluateFormula(field.formulaExpression, formulaInput, {
        allowedFieldKeys: keys,
        precision: field.formulaPrecision,
      });
      merged[field.id] = result;
      const ref = refById.get(field.id);
      if (ref) formulaInput[ref] = result as number | string | boolean | null;
    } catch {
      // Keep previous value until inputs are valid
    }
  }

  return merged;
}

export function fieldIsFormulaDriven(field: FieldPlacementSchema): boolean {
  return Boolean(field.formulaExpression?.trim()) || isCalculatedFieldType(field.fieldType as FieldType);
}