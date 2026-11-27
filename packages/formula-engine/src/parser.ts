import { tokenise, Token } from './lexer';
import { AstNode, FormulaError, ParseOptions, ParseResult } from './types';

const MAX_DEPTH_DEFAULT = 32;
const MAX_LENGTH_DEFAULT = 4096;

const FUNCTIONS = new Set(['IF', 'SUM', 'AVG', 'MIN', 'MAX', 'COUNT', 'ROUND', 'ABS']);

class Parser {
  private pos = 0;
  private depth = 0;

  constructor(
    private tokens: Token[],
    private options: ParseOptions,
  ) {}

  parse(): AstNode {
    const node = this.parseExpression();
    if (this.current().type !== 'EOF') {
      throw new FormulaError('Unexpected tokens after expression', 'SYNTAX');
    }
    return node;
  }

  private current(): Token {
    return this.tokens[this.pos] ?? { type: 'EOF', value: '', pos: -1 };
  }

  private consume(type?: Token['type'], value?: string): Token {
    const t = this.current();
    if (type && t.type !== type) throw new FormulaError(`Expected ${type}`, 'SYNTAX');
    if (value && t.value !== value) throw new FormulaError(`Expected ${value}`, 'SYNTAX');
    this.pos += 1;
    return t;
  }

  private bumpDepth(): void {
    this.depth += 1;
    const max = this.options.maxDepth ?? MAX_DEPTH_DEFAULT;
    if (this.depth > max) throw new FormulaError('Expression too deeply nested', 'COMPLEXITY');
  }

  private parseExpression(): AstNode {
    return this.parseOr();
  }

  private parseOr(): AstNode {
    let left = this.parseAnd();
    while (this.current().type === 'IDENT' && this.current().value === 'OR') {
      this.consume('IDENT', 'OR');
      const right = this.parseAnd();
      left = { type: 'binary', op: 'OR', left, right };
    }
    return left;
  }

  private parseAnd(): AstNode {
    let left = this.parseComparison();
    while (this.current().type === 'IDENT' && this.current().value === 'AND') {
      this.consume('IDENT', 'AND');
      const right = this.parseComparison();
      left = { type: 'binary', op: 'AND', left, right };
    }
    return left;
  }

  private parseComparison(): AstNode {
    let left = this.parseAddSub();
    const ops = ['>', '<', '>=', '<=', '==', '!='] as const;
    while (this.current().type === 'OP' && (ops as readonly string[]).includes(this.current().value)) {
      const op = this.current().value as (typeof ops)[number];
      this.consume('OP');
      const right = this.parseAddSub();
      left = { type: 'binary', op, left, right };
    }
    return left;
  }

  private parseAddSub(): AstNode {
    let left = this.parseMulDiv();
    while (this.current().type === 'OP' && (this.current().value === '+' || this.current().value === '-')) {
      const op = this.current().value as '+' | '-';
      this.consume('OP');
      const right = this.parseMulDiv();
      left = { type: 'binary', op, left, right };
    }
    return left;
  }

  private parseMulDiv(): AstNode {
    let left = this.parseUnary();
    while (this.current().type === 'OP' && ['*', '/', '%'].includes(this.current().value)) {
      const op = this.current().value as '*' | '/' | '%';
      this.consume('OP');
      const right = this.parseUnary();
      left = { type: 'binary', op, left, right };
    }
    return left;
  }

  private parseUnary(): AstNode {
    if (this.current().type === 'IDENT' && this.current().value === 'NOT') {
      this.consume('IDENT', 'NOT');
      this.bumpDepth();
      const arg = this.parseUnary();
      this.depth -= 1;
      return { type: 'unary', op: 'NOT', arg };
    }
    if (this.current().type === 'OP' && this.current().value === '-') {
      this.consume('OP', '-');
      this.bumpDepth();
      const arg = this.parseUnary();
      this.depth -= 1;
      return { type: 'unary', op: 'NEG', arg };
    }
    return this.parsePrimary();
  }

  private parsePrimary(): AstNode {
    this.bumpDepth();
    const t = this.current();
    let node: AstNode;

    if (t.type === 'NUMBER') {
      this.consume('NUMBER');
      node = { type: 'number', value: Number(t.value) };
    } else if (t.type === 'STRING') {
      this.consume('STRING');
      node = { type: 'string', value: t.value };
    } else if (t.type === 'IDENT' && (t.value === 'TRUE' || t.value === 'FALSE')) {
      this.consume('IDENT');
      node = { type: 'boolean', value: t.value === 'TRUE' };
    } else if (t.type === 'IDENT' && FUNCTIONS.has(t.value)) {
      const name = t.value as 'IF' | 'SUM' | 'AVG' | 'MIN' | 'MAX' | 'COUNT' | 'ROUND' | 'ABS';
      this.consume('IDENT');
      this.consume('LPAREN');
      const args: AstNode[] = [];
      if (this.current().type !== 'RPAREN') {
        args.push(this.parseExpression());
        while (this.current().type === 'COMMA') {
          this.consume('COMMA');
          args.push(this.parseExpression());
        }
      }
      this.consume('RPAREN');
      node = { type: 'call', name, args };
    } else if (t.type === 'IDENT') {
      const key = t.value;
      this.consume('IDENT');
      if (this.options.allowedFieldKeys && !this.options.allowedFieldKeys.has(key)) {
        throw new FormulaError(`Unknown field reference: ${key}`, 'UNKNOWN_FIELD');
      }
      node = { type: 'field', key };
    } else if (t.type === 'LPAREN') {
      this.consume('LPAREN');
      node = this.parseExpression();
      this.consume('RPAREN');
    } else {
      throw new FormulaError('Invalid expression', 'SYNTAX');
    }

    this.depth -= 1;
    return node;
  }
}

function collectDependencies(node: AstNode, out = new Set<string>()): string[] {
  switch (node.type) {
    case 'field':
      out.add(node.key);
      break;
    case 'unary':
      collectDependencies(node.arg, out);
      break;
    case 'binary':
      collectDependencies(node.left, out);
      collectDependencies(node.right, out);
      break;
    case 'call':
      node.args.forEach((a) => collectDependencies(a, out));
      break;
    default:
      break;
  }
  return [...out];
}

export function detectCircularDependencies(
  formulas: Record<string, { dependencies: string[] }>,
): string[] | null {
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const cycle: string[] = [];

  function dfs(key: string): boolean {
    if (visiting.has(key)) {
      cycle.push(key);
      return true;
    }
    if (visited.has(key)) return false;
    visiting.add(key);
    const deps = formulas[key]?.dependencies ?? [];
    for (const d of deps) {
      if (formulas[d] && dfs(d)) {
        cycle.push(key);
        return true;
      }
    }
    visiting.delete(key);
    visited.add(key);
    return false;
  }

  for (const key of Object.keys(formulas)) {
    if (dfs(key)) return cycle.reverse();
  }
  return null;
}

export function parseFormula(expression: string, options: ParseOptions = {}): ParseResult {
  const maxLen = options.maxLength ?? MAX_LENGTH_DEFAULT;
  if (expression.length > maxLen) {
    throw new FormulaError('Expression exceeds maximum length', 'COMPLEXITY');
  }
  const tokens = tokenise(expression);
  const parser = new Parser(tokens, options);
  const ast = parser.parse();
  const dependencies = collectDependencies(ast);
  return { ast, dependencies };
}