export type TokenType =
  | 'NUMBER'
  | 'STRING'
  | 'IDENT'
  | 'LPAREN'
  | 'RPAREN'
  | 'COMMA'
  | 'OP'
  | 'EOF';

export interface Token {
  type: TokenType;
  value: string;
  pos: number;
}

const IDENT = /^[A-Za-z_][A-Za-z0-9_]*/;
const NUMBER = /^\d+(\.\d+)?/;

export function tokenise(expression: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const input = expression.trim();

  while (i < input.length) {
  const pos = i;
  const ch = input[i];

  if (/\s/.test(ch)) {
    i += 1;
    continue;
  }
  if (ch === '(') {
    tokens.push({ type: 'LPAREN', value: '(', pos });
    i += 1;
    continue;
  }
  if (ch === ')') {
    tokens.push({ type: 'RPAREN', value: ')', pos });
    i += 1;
    continue;
  }
  if (ch === ',') {
    tokens.push({ type: 'COMMA', value: ',', pos });
    i += 1;
    continue;
  }
  if (ch === '"' || ch === "'") {
    const quote = ch;
    i += 1;
    let s = '';
    while (i < input.length && input[i] !== quote) {
      s += input[i];
      i += 1;
    }
    if (i >= input.length) throw new Error(`Unterminated string at ${pos}`);
    i += 1;
    tokens.push({ type: 'STRING', value: s, pos });
    continue;
  }
  const two = input.slice(i, i + 2);
  if (['>=', '<=', '==', '!='].includes(two)) {
    tokens.push({ type: 'OP', value: two, pos });
    i += 2;
    continue;
  }
  if ('+-*/%><'.includes(ch)) {
    tokens.push({ type: 'OP', value: ch, pos });
    i += 1;
    continue;
  }
  const rest = input.slice(i);
  const num = rest.match(NUMBER);
  if (num) {
    tokens.push({ type: 'NUMBER', value: num[0], pos });
    i += num[0].length;
    continue;
  }
  const id = rest.match(IDENT);
  if (id) {
    const v = id[0];
    const upper = v.toUpperCase();
    const keywords = ['AND', 'OR', 'NOT', 'IF', 'SUM', 'AVG', 'MIN', 'MAX', 'COUNT', 'ROUND', 'ABS', 'TRUE', 'FALSE'];
    i += v.length;
    let ident = keywords.includes(upper) ? upper : v;
    if (!keywords.includes(upper) && input[i] === '.') {
      const dotted = input.slice(i + 1).match(IDENT);
      if (dotted) {
        ident = `${v}.${dotted[0]}`;
        i += 1 + dotted[0].length;
      }
    }
    tokens.push({ type: 'IDENT', value: ident, pos });
    continue;
  }
  throw new Error(`Unexpected character "${ch}" at position ${i}`);
  }

  tokens.push({ type: 'EOF', value: '', pos: i });
  return tokens;
}