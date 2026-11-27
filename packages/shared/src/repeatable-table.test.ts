import { describe, expect, it } from 'vitest';
import { defaultRepeatableTableConfig, groupSummaryDisplayRows, summaryDisplayColumn, RepeatableTableColumn, RepeatableTableSummary } from './repeatable-table';

const credit: RepeatableTableColumn = {
  id: 'col_credit',
  key: 'credit',
  label: 'Credit',
  fieldType: 'currency',
  align: 'right',
};

function summary(patch: Partial<RepeatableTableSummary> & Pick<RepeatableTableSummary, 'id' | 'formulaExpression'>): RepeatableTableSummary {
  return {
    key: patch.id,
    label: 'Grand total',
    ...patch,
  };
}

describe('summary display columns', () => {
  const columns = [...defaultRepeatableTableConfig().columns, credit];

  it('places each column total under that column on one grand total row', () => {
    const rows = groupSummaryDisplayRows(
      [
        summary({ id: 'amount_total', formulaExpression: 'SUM(amount)' }),
        summary({ id: 'credit_total', formulaExpression: 'SUM(credit)' }),
      ],
      columns,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].label).toBe('Grand total');
    expect(Object.keys(rows[0].cells)).toEqual(['amount', 'credit']);
    expect(rows[0].trailing).toEqual([]);
  });

  it('keeps an arbitrary formula at the end of the row unless a column is chosen', () => {
    const formula = summary({ id: 'net', formulaExpression: 'SUM(amount) - SUM(credit)' });
    expect(summaryDisplayColumn(formula, columns)).toBeUndefined();
    expect(summaryDisplayColumn({ ...formula, columnKey: 'credit' }, columns)).toBe('credit');
    expect(summaryDisplayColumn({ ...formula, formulaExpression: 'SUM(amount)', columnKey: '' }, columns)).toBeUndefined();
  });

  it('reads a qualified column total', () => {
    expect(summaryDisplayColumn(summary({ id: 'amount_total', formulaExpression: 'SUM(monthly_expenses.amount)' }), columns)).toBe('amount');
  });
});
