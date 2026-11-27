import { describe, expect, it } from 'vitest';
import { evaluateConditionalRule, isFieldRequired, isFieldVisible } from './conditional-rules';

describe('conditional rules', () => {
  it('evaluates eq and empty', () => {
    expect(evaluateConditionalRule({ fieldKey: 'a', operator: 'eq', value: 'x' }, { a: 'x' })).toBe(true);
    expect(evaluateConditionalRule({ fieldKey: 'a', operator: 'empty' }, { a: '' })).toBe(true);
  });

  it('required when rule matches', () => {
    const placement = {
      required: false,
      validation: { requiredWhen: { fieldKey: 'use_notes', operator: 'truthy' as const } },
    };
    expect(isFieldRequired(placement, { use_notes: false })).toBe(false);
    expect(isFieldRequired(placement, { use_notes: true })).toBe(true);
  });

  it('visibility when rule matches', () => {
    const placement = {
      validation: { visibilityRule: { fieldKey: 'priority', operator: 'eq' as const, value: 'high' } },
    };
    expect(isFieldVisible(placement, { priority: 'low' })).toBe(false);
    expect(isFieldVisible(placement, { priority: 'high' })).toBe(true);
  });
});