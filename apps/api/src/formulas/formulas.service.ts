import { BadRequestException, Injectable } from '@nestjs/common';
import {
  detectCircularDependencies,
  evaluateFormula,
  evaluateRepeatableTable,
  parseFormula,
  FormulaError,
  RepeatableTableSpec,
} from '@wurqi/formula-engine';
import {
  buildFormulaAllowedKeys,
  buildPlacementRefById,
  FieldPlacementSchema,
  FormVersionSchema,
  formulaValuesFromPlacements,
  isCalculatedFieldType,
  isRepeatableTableType,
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

@Injectable()
export class FormulasService {
  async validateExpression(expression: string, allowedFieldKeys: Set<string>) {
    if (!expression.trim()) {
      return { ast: null, dependencies: [] as string[] };
    }
    try {
      const { ast, dependencies } = parseFormula(expression, { allowedFieldKeys });
      return { ast, dependencies };
    } catch (e) {
      const err = e instanceof FormulaError ? e : new FormulaError(String(e), 'SYNTAX');
      throw new BadRequestException({ code: err.code, message: err.message });
    }
  }

  async validateFormFormulaGraph(schema: FormVersionSchema) {
    const keys = new Set(buildFormulaAllowedKeys(schema.fields));
    const graph: Record<string, { dependencies: string[] }> = {};
    const refById = buildPlacementRefById(schema.fields);

    for (const f of schema.fields) {
      if (isRepeatableTableType(f.fieldType)) {
        if (!f.table) throw new BadRequestException({ message: `Repeatable table ${f.fieldKey} is not configured` });
        const ref = refById.get(f.id) ?? f.fieldKey;
        try {
          evaluateRepeatableTable(tableSpec(ref, f.table, f.required), [], { strict: true, verifySubmitted: false });
        } catch (e) {
          const err = e instanceof FormulaError ? e : new FormulaError(String(e), 'SYNTAX');
          if (err.message !== 'At least one row is required' && !err.message.startsWith('At least')) {
            throw new BadRequestException({ fieldKey: ref, code: err.code, message: err.message });
          }
        }
      }
      if (!f.formulaExpression) continue;
      await this.validateExpression(f.formulaExpression, keys);
      const ref = refById.get(f.id) ?? f.fieldKey;
      graph[ref] = {
        dependencies: parseFormula(f.formulaExpression, { allowedFieldKeys: keys }).dependencies,
      };
    }

    const cycle = detectCircularDependencies(graph);
    if (cycle) {
      throw new BadRequestException({
        code: 'CIRCULAR',
        message: `Circular formula dependency: ${cycle.join(' -> ')}`,
      });
    }
  }

  private applyTables(schema: FormVersionSchema, values: Record<string, unknown>, verifySubmitted: boolean) {
    const refById = buildPlacementRefById(schema.fields);
    const out = { ...values };
    for (const field of schema.fields) {
      if (!isRepeatableTableType(field.fieldType) || !field.table) continue;
      const ref = refById.get(field.id) ?? field.fieldKey;
      const raw = out[ref] ?? out[field.id] ?? out[field.fieldKey] ?? field.defaultValue ?? null;
      try {
        const result = evaluateRepeatableTable(tableSpec(ref, field.table, field.required), raw, {
          strict: true,
          verifySubmitted,
        });
        out[ref] = { rows: result.rows, summaries: result.summaries };
      } catch (e) {
        const err = e instanceof FormulaError ? e : new FormulaError(String(e), 'SYNTAX');
        throw new BadRequestException({ fieldKey: ref, code: err.code, message: err.message });
      }
    }
    return out;
  }

  evaluateForSubmit(schema: FormVersionSchema, values: Record<string, unknown>) {
    const keys = new Set(buildFormulaAllowedKeys(schema.fields));
    const refById = buildPlacementRefById(schema.fields);
    const out = this.applyTables(schema, values, true);
    const numericValues = formulaValuesFromPlacements(schema.fields, out) as Record<
      string,
      number | string | boolean | null | number[]
    >;

    for (const field of schema.fields) {
      if (!field.formulaExpression) continue;
      const ref = refById.get(field.id) ?? field.fieldKey;
      try {
        const result = evaluateFormula(field.formulaExpression, numericValues, {
          allowedFieldKeys: keys,
          precision: field.formulaPrecision,
        });
        out[ref] = result;
        numericValues[ref] = result as number | string | boolean | null;
      } catch (e) {
        const err = e instanceof FormulaError ? e : new FormulaError(String(e), 'SYNTAX');
        throw new BadRequestException({
          fieldKey: ref,
          code: err.code,
          message: err.message,
        });
      }
    }

    for (const field of schema.fields) {
      if (isCalculatedFieldType(field.fieldType) && field.readOnly !== false) {
        const ref = refById.get(field.id) ?? field.fieldKey;
        const submitted = values[ref];
        const computed = out[ref];
        if (submitted !== undefined && submitted !== computed) {
          throw new BadRequestException({
            fieldKey: ref,
            message: 'Calculated field value mismatch',
          });
        }
      }
    }

    return out;
  }

  testExpression(
    expression: string,
    allowedFieldKeys: string[],
    sampleValues: Record<string, unknown>,
  ) {
    const keys = new Set(allowedFieldKeys);
    this.validateExpression(expression, keys);
    const coerced: Record<string, number | string | boolean | null | number[]> = {};
    for (const [k, v] of Object.entries(sampleValues)) {
      if (Array.isArray(v) && v.every((item) => typeof item === 'number')) {
        coerced[k] = v as number[];
      } else if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean' || v === null) {
        coerced[k] = v;
      } else {
        coerced[k] = null;
      }
    }
    return evaluateFormula(expression, coerced, { allowedFieldKeys: keys });
  }
}