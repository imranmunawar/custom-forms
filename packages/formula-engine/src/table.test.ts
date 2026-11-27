import { describe, expect, it } from 'vitest';
import { evaluateFormula, parseFormula } from './index';
import { evaluateRepeatableTable, RepeatableTableSpec } from './table';

const householdRows = [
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

function expensesSpec(extra: Partial<RepeatableTableSpec> = {}): RepeatableTableSpec {
  return {
    tableKey: 'monthly_expenses',
    minRows: 0,
    maxRows: null,
    allowAddRows: true,
    allowRemoveRows: true,
    initialRows: 1,
    columns: [
      { key: 'item_number', fieldType: 'number', autoNumber: true },
      { key: 'item', fieldType: 'text', required: true },
      { key: 'amount', fieldType: 'currency' },
    ],
    summaries: [{ key: 'grand_total', formulaExpression: 'SUM(amount)', precision: 2 }],
    ...extra,
  };
}

describe('repeatable table formulas', () => {
  it('parses a qualified column reference', () => {
    const { dependencies } = parseFormula('SUM(monthly_expenses.amount)', {
      allowedFieldKeys: new Set(['monthly_expenses.amount']),
    });
    expect(dependencies).toEqual(['monthly_expenses.amount']);
  });

  it('sums the household expense rows', () => {
    const result = evaluateRepeatableTable(expensesSpec(), householdRows, { verifySubmitted: true });
    expect(result.rows).toHaveLength(12);
    expect(result.rows[0]).toMatchObject({ item_number: 1, item: 'Home Grocery + Expense', amount: 60000 });
    expect(result.rows[11].item_number).toBe(12);
    expect(result.summaries.grand_total).toBe(140467);
  });

  it('calculates each row independently and rejects a tampered line total', () => {
    const spec = expensesSpec({
      columns: [
        { key: 'quantity', fieldType: 'number' },
        { key: 'unit_price', fieldType: 'currency' },
        { key: 'line_total', fieldType: 'currency', formulaExpression: 'quantity * unit_price', formulaPrecision: 2 },
      ],
      summaries: [{ key: 'grand_total', formulaExpression: 'SUM(line_total)', precision: 2 }],
    });
    const result = evaluateRepeatableTable(spec, [
      { quantity: 2, unit_price: 10 },
      { quantity: 3, unit_price: 4.5 },
    ]);
    expect(result.rows.map((row) => row.line_total)).toEqual([20, 13.5]);
    expect(result.summaries.grand_total).toBe(33.5);

    expect(() =>
      evaluateRepeatableTable(
        spec,
        {
          rows: [{ quantity: 2, unit_price: 10, line_total: 999 }],
          summaries: { grand_total: 1 },
        },
        { verifySubmitted: true },
      ),
    ).toThrow(/does not match/);
  });

  it('supports aggregate, rounding, conditional and absolute expressions', () => {
    const spec = expensesSpec({
      columns: [
        { key: 'amount', fieldType: 'currency' },
        {
          key: 'surcharge',
          fieldType: 'currency',
          formulaExpression: 'IF(amount > 10000, amount * 0.10, 0)',
          formulaPrecision: 2,
        },
      ],
      summaries: [
        { key: 'average', formulaExpression: 'ROUND(AVG(amount), 2)', precision: 2 },
        { key: 'highest', formulaExpression: 'MAX(amount)' },
        { key: 'lowest', formulaExpression: 'MIN(amount)' },
        { key: 'entries', formulaExpression: 'COUNT(amount)' },
        { key: 'absolute_adjustment', formulaExpression: 'ABS(SUM(amount) - 100)' },
      ],
    });
    const result = evaluateRepeatableTable(spec, [{ amount: 20000 }, { amount: -5 }, { amount: 10 }]);
    expect(result.rows[0].surcharge).toBe(2000);
    expect(result.rows[1].surcharge).toBe(0);
    expect(result.summaries.average).toBe(6668.33);
    expect(result.summaries.highest).toBe(20000);
    expect(result.summaries.lowest).toBe(-5);
    expect(result.summaries.entries).toBe(3);
    expect(result.summaries.absolute_adjustment).toBe(19905);
  });

  it('detects circular column formulas and division by zero', () => {
    expect(() =>
      evaluateRepeatableTable(
        expensesSpec({
          columns: [
            { key: 'a', fieldType: 'number', formulaExpression: 'b + 1' },
            { key: 'b', fieldType: 'number', formulaExpression: 'a + 1' },
          ],
          summaries: [],
        }),
        [{}],
      ),
    ).toThrow(/Circular/);

    expect(() =>
      evaluateRepeatableTable(
        expensesSpec({
          columns: [
            { key: 'amount', fieldType: 'number' },
            { key: 'ratio', fieldType: 'number', formulaExpression: '1 / amount' },
          ],
          summaries: [],
        }),
        [{ amount: 0 }],
      ),
    ).toThrow(/Division by zero/);
  });

  it('evaluates a form-level aggregate over a column vector', () => {
    const value = evaluateFormula('ROUND(AVG(monthly_expenses.amount), 2)', {
      'monthly_expenses.amount': [10, 20, 30],
    });
    expect(value).toBe(20);
  });
});
