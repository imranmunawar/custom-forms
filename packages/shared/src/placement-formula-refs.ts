import { FieldPlacementSchema, FormVersionSchema } from './form-schema';
import { isRepeatableTableType, repeatableTableFormulaValues } from './repeatable-table';

/** Unique formula token for a placement (disambiguates duplicate catalogue keys on one form). */
export function placementFormulaRef(fieldKey: string, indexAmongSameKey: number, totalWithSameKey: number): string {
  if (totalWithSameKey === 1) return fieldKey;
  return `${fieldKey}_${indexAmongSameKey}`;
}

export function buildPlacementRefById(fields: FieldPlacementSchema[]): Map<string, string> {
  const counts = new Map<string, number>();
  for (const f of fields) {
    counts.set(f.fieldKey, (counts.get(f.fieldKey) ?? 0) + 1);
  }
  const seen = new Map<string, number>();
  const out = new Map<string, string>();
  for (const f of fields) {
    const total = counts.get(f.fieldKey) ?? 1;
    const n = (seen.get(f.fieldKey) ?? 0) + 1;
    seen.set(f.fieldKey, n);
    out.set(f.id, placementFormulaRef(f.fieldKey, n, total));
  }
  return out;
}

export function buildFormulaAllowedKeys(fields: FieldPlacementSchema[]): string[] {
  const refById = buildPlacementRefById(fields);
  const keys = [...refById.values()];
  for (const field of fields) {
    if (!isRepeatableTableType(field.fieldType) || !field.table) continue;
    const ref = refById.get(field.id) ?? field.fieldKey;
    for (const column of field.table.columns) keys.push(`${ref}.${column.key}`);
    for (const summary of field.table.summaries) keys.push(`${ref}.${summary.key}`);
  }
  return [...new Set(keys)];
}

export function placementConfigFromField(field: FieldPlacementSchema): Record<string, unknown> {
  return {
    labelOverride: field.labelOverride,
    descriptionOverride: field.descriptionOverride,
    placeholder: field.placeholder,
    required: field.required,
    readOnly: field.readOnly,
    defaultValue: field.defaultValue,
    validation: field.validation,
    ...(field.table ? { table: field.table } : {}),
  };
}

export interface FormulaPlacementOperand {
  placementId: string;
  ref: string;
  fieldKey: string;
  fieldType: string;
  label: string;
  sectionTitle?: string;
}

export function listFormulaOperands(
  schema: FormVersionSchema,
  excludePlacementId?: string,
): FormulaPlacementOperand[] {
  const refById = buildPlacementRefById(schema.fields);
  const sectionTitle = new Map(schema.sections.map((s) => [s.id, s.title]));
  const operands: FormulaPlacementOperand[] = [];
  for (const f of schema.fields) {
    if (f.id === excludePlacementId || isRepeatableTableType(f.fieldType)) continue;
    operands.push({
      placementId: f.id,
      ref: refById.get(f.id) ?? f.fieldKey,
      fieldKey: f.fieldKey,
      fieldType: f.fieldType,
      label: f.labelOverride?.trim() || f.fieldKey,
      sectionTitle: sectionTitle.get(f.sectionId),
    });
  }
  for (const f of schema.fields) {
    if (f.id === excludePlacementId || !isRepeatableTableType(f.fieldType) || !f.table) continue;
    const ref = refById.get(f.id) ?? f.fieldKey;
    const tableLabel = f.labelOverride?.trim() || f.fieldKey;
    for (const column of f.table.columns) {
      if (column.autoNumber) continue;
      operands.push({
        placementId: `${f.id}:${column.key}`,
        ref: `${ref}.${column.key}`,
        fieldKey: `${f.fieldKey}.${column.key}`,
        fieldType: column.formulaExpression ? 'formula' : column.fieldType,
        label: `${tableLabel} · ${column.label}`,
        sectionTitle: sectionTitle.get(f.sectionId),
      });
    }
    for (const summary of f.table.summaries) {
      operands.push({
        placementId: `${f.id}:summary:${summary.key}`,
        ref: `${ref}.${summary.key}`,
        fieldKey: `${f.fieldKey}.${summary.key}`,
        fieldType: 'formula',
        label: `${tableLabel} · ${summary.label}`,
        sectionTitle: sectionTitle.get(f.sectionId),
      });
    }
  }
  return operands;
}

/** Map form values (keyed by placement id or legacy fieldKey) to formula reference keys. */
export function formulaValuesFromPlacements(
  fields: FieldPlacementSchema[],
  values: Record<string, unknown>,
): Record<string, unknown> {
  const refById = buildPlacementRefById(fields);
  const out: Record<string, unknown> = { ...values };
  for (const f of fields) {
    const ref = refById.get(f.id)!;
    if (values[f.id] !== undefined) {
      out[ref] = values[f.id];
    }
    if (values[ref] === undefined && values[f.fieldKey] !== undefined) {
      out[ref] = values[f.fieldKey];
    }
    if (isRepeatableTableType(f.fieldType) && f.table) {
      Object.assign(out, repeatableTableFormulaValues(ref, f.table, out[ref] ?? out[f.id]));
    }
  }
  return out;
}

/** Flatten to reference keys for API submit (one value per formula ref). */
export function submitValuesByFormulaRef(
  fields: FieldPlacementSchema[],
  valuesByPlacementId: Record<string, unknown>,
): Record<string, unknown> {
  const refById = buildPlacementRefById(fields);
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const ref = refById.get(f.id)!;
    if (valuesByPlacementId[f.id] !== undefined) {
      out[ref] = valuesByPlacementId[f.id];
    }
  }
  return out;
}