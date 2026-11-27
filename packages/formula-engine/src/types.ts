export type FormulaValue = number | string | boolean | null | number[];

export type AstNode =
  | { type: 'number'; value: number }
  | { type: 'string'; value: string }
  | { type: 'boolean'; value: boolean }
  | { type: 'field'; key: string }
  | { type: 'unary'; op: 'NOT' | 'NEG'; arg: AstNode }
  | { type: 'binary'; op: '+' | '-' | '*' | '/' | '%' | '>' | '<' | '>=' | '<=' | '==' | '!=' | 'AND' | 'OR'; left: AstNode; right: AstNode }
  | { type: 'call'; name: 'IF' | 'SUM' | 'AVG' | 'MIN' | 'MAX' | 'COUNT' | 'ROUND' | 'ABS'; args: AstNode[] };

export interface ParseOptions {
  maxLength?: number;
  maxDepth?: number;
  allowedFieldKeys?: Set<string>;
}

export interface ParseResult {
  ast: AstNode;
  dependencies: string[];
}

export interface EvaluateOptions {
  values: Record<string, FormulaValue>;
  precision?: number;
  rounding?: 'half_up' | 'floor' | 'ceil';
}

export class FormulaError extends Error {
  constructor(
    message: string,
    public readonly code:
      | 'SYNTAX'
      | 'UNKNOWN_FIELD'
      | 'UNKNOWN_FUNCTION'
      | 'TYPE_ERROR'
      | 'DIVISION_BY_ZERO'
      | 'COMPLEXITY'
      | 'CIRCULAR',
  ) {
    super(message);
    this.name = 'FormulaError';
  }
}