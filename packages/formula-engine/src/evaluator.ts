import { AstNode, EvaluateOptions, FormulaError, FormulaValue } from './types';

function asNumber(v: FormulaValue, context: string): number {
  if (v === null || v === undefined || v === '') return 0;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'number') return v;
  if (Array.isArray(v)) {
    if (!v.length) return 0;
    return v.map((x, i) => asNumber(x as FormulaValue, `${context}[${i}]`)).reduce((s, n) => s + n, 0);
  }
  const n = Number(v);
  if (Number.isNaN(n)) throw new FormulaError(`Expected number for ${context}`, 'TYPE_ERROR');
  return n;
}

function expandNumericList(v: FormulaValue, context: string): number[] {
  if (Array.isArray(v)) {
    return v.map((x, i) => asNumber(x as FormulaValue, `${context}[${i}]`));
  }
  if (typeof v === 'string' && v.includes('\n')) {
    return v
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, i) => asNumber(line, `${context} line ${i + 1}`));
  }
  return [asNumber(v, context)];
}

function asBoolean(v: FormulaValue): boolean {
  if (typeof v === 'boolean') return v;
  if (v === null) return false;
  if (typeof v === 'number') return v !== 0;
  return Boolean(v);
}

function roundValue(n: number, precision: number, mode: EvaluateOptions['rounding']): number {
  if (precision === undefined || precision < 0) return n;
  const factor = 10 ** precision;
  switch (mode) {
    case 'floor':
      return Math.floor(n * factor) / factor;
    case 'ceil':
      return Math.ceil(n * factor) / factor;
    default:
      return Math.round(n * factor) / factor;
  }
}

export function evaluateAst(ast: AstNode, options: EvaluateOptions): FormulaValue {
  const evalNode = (node: AstNode): FormulaValue => {
    switch (node.type) {
      case 'number':
        return node.value;
      case 'string':
        return node.value;
      case 'boolean':
        return node.value;
      case 'field': {
        return options.values[node.key] ?? null;
      }
      case 'unary': {
        const v = evalNode(node.arg);
        if (node.op === 'NOT') return !asBoolean(v);
        return -asNumber(v, 'unary minus');
      }
      case 'binary': {
        const l = evalNode(node.left);
        const r = evalNode(node.right);
        switch (node.op) {
          case '+':
            return asNumber(l, '+') + asNumber(r, '+');
          case '-':
            return asNumber(l, '-') - asNumber(r, '-');
          case '*':
            return asNumber(l, '*') * asNumber(r, '*');
          case '/': {
            const denom = asNumber(r, '/');
            if (denom === 0) throw new FormulaError('Division by zero', 'DIVISION_BY_ZERO');
            return asNumber(l, '/') / denom;
          }
          case '%':
            return asNumber(l, '%') % asNumber(r, '%');
          case '>':
            return asNumber(l, '>') > asNumber(r, '>');
          case '<':
            return asNumber(l, '<') < asNumber(r, '<');
          case '>=':
            return asNumber(l, '>=') >= asNumber(r, '>=');
          case '<=':
            return asNumber(l, '<=') <= asNumber(r, '<=');
          case '==':
            return l === r;
          case '!=':
            return l !== r;
          case 'AND':
            return asBoolean(l) && asBoolean(r);
          case 'OR':
            return asBoolean(l) || asBoolean(r);
          default:
            throw new FormulaError('Unsupported operator', 'SYNTAX');
        }
      }
      case 'call': {
        const args = node.args.map((a) => evalNode(a));
        switch (node.name) {
          case 'IF': {
            if (args.length !== 3) throw new FormulaError('IF requires 3 arguments', 'SYNTAX');
            return asBoolean(args[0]) ? args[1] : args[2];
          }
          case 'SUM':
          case 'AVG':
          case 'MIN':
          case 'MAX': {
            const nums = args.flatMap((a, i) => expandNumericList(a, `${node.name} arg ${i + 1}`));
            if (nums.length === 0) return 0;
            if (node.name === 'SUM') return nums.reduce((s, n) => s + n, 0);
            if (node.name === 'AVG') return nums.reduce((s, n) => s + n, 0) / nums.length;
            if (node.name === 'MIN') return Math.min(...nums);
            return Math.max(...nums);
          }
          case 'COUNT': {
            if (args.length === 0) return 0;
            return args.reduce<number>((total, arg) => {
              if (Array.isArray(arg)) return total + arg.length;
              if (arg === null || arg === '') return total;
              return total + 1;
            }, 0);
          }
          case 'ROUND': {
            if (args.length < 1) throw new FormulaError('ROUND requires at least 1 argument', 'SYNTAX');
            const prec = args.length > 1 ? asNumber(args[1], 'ROUND precision') : 0;
            const mode = options.rounding ?? 'half_up';
            if (Array.isArray(args[0])) {
              return args[0].map((n, i) => roundValue(asNumber(n, `ROUND[${i}]`), prec, mode));
            }
            return roundValue(asNumber(args[0], 'ROUND'), prec, mode);
          }
          case 'ABS': {
            if (args.length < 1) throw new FormulaError('ABS requires 1 argument', 'SYNTAX');
            if (Array.isArray(args[0])) {
              return args[0].map((n, i) => Math.abs(asNumber(n, `ABS[${i}]`)));
            }
            return Math.abs(asNumber(args[0], 'ABS'));
          }
          default:
            throw new FormulaError('Unknown function', 'UNKNOWN_FUNCTION');
        }
      }
      default:
        throw new FormulaError('Invalid AST node', 'SYNTAX');
    }
  };

  const result = evalNode(ast);
  if (typeof result === 'number' && options.precision !== undefined) {
    return roundValue(result, options.precision, options.rounding ?? 'half_up');
  }
  return result;
}