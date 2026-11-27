/** Simple conditional rules for v0.2 — same contract on web and API */

export type ConditionalOperator = 'eq' | 'neq' | 'empty' | 'not_empty' | 'truthy';

export interface ConditionalRule {
  fieldKey: string;
  operator: ConditionalOperator;
  /** Compared value for eq / neq */
  value?: unknown;
}

export function isEmptyValue(value: unknown): boolean {
  return value === undefined || value === null || value === '';
}

export function evaluateConditionalRule(
  rule: ConditionalRule | undefined,
  values: Record<string, unknown>,
): boolean {
  if (!rule) return true;
  const actual = values[rule.fieldKey];
  switch (rule.operator) {
    case 'eq':
      return actual === rule.value;
    case 'neq':
      return actual !== rule.value;
    case 'empty':
      return isEmptyValue(actual);
    case 'not_empty':
      return !isEmptyValue(actual);
    case 'truthy':
      return Boolean(actual);
    default:
      return true;
  }
}

export function isFieldVisible(
  placement: { validation?: Record<string, unknown> },
  values: Record<string, unknown>,
): boolean {
  const rule = placement.validation?.visibilityRule as ConditionalRule | undefined;
  return evaluateConditionalRule(rule, values);
}

export function isFieldRequired(
  placement: { required?: boolean; validation?: Record<string, unknown> },
  values: Record<string, unknown>,
): boolean {
  if (placement.required) return true;
  const rule = placement.validation?.requiredWhen as ConditionalRule | undefined;
  if (!rule) return false;
  return evaluateConditionalRule(rule, values);
}