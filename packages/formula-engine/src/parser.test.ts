import { describe, expect, it } from 'vitest';
import { detectCircularDependencies, parseFormula } from './parser';
import { evaluateAst } from './evaluator';
import { evaluateFormula } from './index';

describe('formula parser', () => {
  it('parses budget example from PRD', () => {
    const expr = '(Development_Hours * Hourly_Rate) + Additional_Cost';
    const keys = new Set(['Development_Hours', 'Hourly_Rate', 'Additional_Cost']);
    const { ast, dependencies } = parseFormula(expr, { allowedFieldKeys: keys });
    expect(dependencies.sort()).toEqual(['Additional_Cost', 'Development_Hours', 'Hourly_Rate']);
    const result = evaluateAst(ast, {
      values: { Development_Hours: 120, Hourly_Rate: 50, Additional_Cost: 500 },
    });
    expect(result).toBe(6500);
  });

  it('rejects unknown field references', () => {
    expect(() => parseFormula('Unknown_Field + 1', { allowedFieldKeys: new Set(['a']) })).toThrow();
  });

  it('detects circular dependencies', () => {
    const cycle = detectCircularDependencies({
      a: { dependencies: ['b'] },
      b: { dependencies: ['a'] },
    });
    expect(cycle).not.toBeNull();
  });

  it('evaluates IF and functions', () => {
    const v = evaluateFormula('IF(Score >= 50, ROUND(AVG(10, 20, 30), 1), 0)', { Score: 60 });
    expect(v).toBe(20);
  });
});