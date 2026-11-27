export * from './types';
export { parseFormula, detectCircularDependencies } from './parser';
export { evaluateAst } from './evaluator';
export { tokenise } from './lexer';
export { evaluateRepeatableTable, validateRepeatableTableSpec } from './table';
export type { RepeatableColumnSpec, RepeatableSummarySpec, RepeatableTableSpec, RepeatableTableResult } from './table';

import { parseFormula } from './parser';
import { evaluateAst } from './evaluator';
import { EvaluateOptions, FormulaValue } from './types';

export function evaluateFormula(
  expression: string,
  values: Record<string, FormulaValue>,
  options: Omit<EvaluateOptions, 'values'> & { allowedFieldKeys?: Set<string> } = {},
): FormulaValue {
  const { allowedFieldKeys, ...evalOpts } = options;
  const { ast } = parseFormula(expression, { allowedFieldKeys });
  return evaluateAst(ast, { ...evalOpts, values });
}