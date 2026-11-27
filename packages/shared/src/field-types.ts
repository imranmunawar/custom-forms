export const FIELD_TYPE_CATALOGUE = [
  'text',
  'textarea',
  'number',
  'email',
  'url',
  'date',
  'time',
  'datetime',
  'dropdown',
  'multi_select',
  'radio',
  'checkbox',
  'yes_no',
  'toggle',
  'currency',
  'percentage',
  'number_lines',
  'rating',
  'user',
  'team',
  'work_item',
  'attachment',
  'image',
  'formula',
  'calculated_number',
  'calculated_currency',
  'repeatable_table',
] as const;

export type FieldType = (typeof FIELD_TYPE_CATALOGUE)[number];

export type FieldOwnership = 'system' | 'tenant';

export type FieldStatus = 'active' | 'inactive' | 'retired';

export type FormVersionStatus = 'draft' | 'published' | 'inactive' | 'retired';

export type SubmissionStatus = 'draft' | 'submitted';

export interface FieldTypeDefinition {
  type: FieldType;
  category: 'basic' | 'datetime' | 'selection' | 'boolean' | 'advanced' | 'relationship' | 'file' | 'calculated';
  label: string;
  supportsOptions: boolean;
  supportsFormula: boolean;
  defaultOutput?: 'string' | 'number' | 'boolean' | 'date' | 'json';
}

export const FIELD_TYPE_REGISTRY: Record<FieldType, FieldTypeDefinition> = {
  text: { type: 'text', category: 'basic', label: 'Text', supportsOptions: false, supportsFormula: false, defaultOutput: 'string' },
  textarea: { type: 'textarea', category: 'basic', label: 'Textarea', supportsOptions: false, supportsFormula: false, defaultOutput: 'string' },
  number: { type: 'number', category: 'basic', label: 'Number', supportsOptions: false, supportsFormula: true, defaultOutput: 'number' },
  email: { type: 'email', category: 'basic', label: 'Email', supportsOptions: false, supportsFormula: false, defaultOutput: 'string' },
  url: { type: 'url', category: 'basic', label: 'URL', supportsOptions: false, supportsFormula: false, defaultOutput: 'string' },
  date: { type: 'date', category: 'datetime', label: 'Date', supportsOptions: false, supportsFormula: false, defaultOutput: 'date' },
  time: { type: 'time', category: 'datetime', label: 'Time', supportsOptions: false, supportsFormula: false, defaultOutput: 'string' },
  datetime: { type: 'datetime', category: 'datetime', label: 'Date & time', supportsOptions: false, supportsFormula: false, defaultOutput: 'date' },
  dropdown: { type: 'dropdown', category: 'selection', label: 'Dropdown', supportsOptions: true, supportsFormula: false, defaultOutput: 'string' },
  multi_select: {
    type: 'multi_select',
    category: 'selection',
    label: 'Multi Selector',
    supportsOptions: true,
    supportsFormula: false,
    defaultOutput: 'json',
  },
  radio: { type: 'radio', category: 'selection', label: 'Radio', supportsOptions: true, supportsFormula: false, defaultOutput: 'string' },
  checkbox: { type: 'checkbox', category: 'selection', label: 'Checkbox', supportsOptions: true, supportsFormula: false, defaultOutput: 'json' },
  yes_no: { type: 'yes_no', category: 'boolean', label: 'Yes/No', supportsOptions: false, supportsFormula: true, defaultOutput: 'boolean' },
  toggle: { type: 'toggle', category: 'boolean', label: 'Toggle', supportsOptions: false, supportsFormula: true, defaultOutput: 'boolean' },
  currency: { type: 'currency', category: 'advanced', label: 'Currency', supportsOptions: false, supportsFormula: true, defaultOutput: 'number' },
  percentage: { type: 'percentage', category: 'advanced', label: 'Percentage', supportsOptions: false, supportsFormula: true, defaultOutput: 'number' },
  number_lines: {
    type: 'number_lines',
    category: 'advanced',
    label: 'Amount list',
    supportsOptions: false,
    supportsFormula: true,
    defaultOutput: 'json',
  },
  rating: { type: 'rating', category: 'advanced', label: 'Rating', supportsOptions: false, supportsFormula: true, defaultOutput: 'number' },
  user: { type: 'user', category: 'relationship', label: 'User', supportsOptions: false, supportsFormula: false, defaultOutput: 'string' },
  team: { type: 'team', category: 'relationship', label: 'Team', supportsOptions: false, supportsFormula: false, defaultOutput: 'string' },
  work_item: { type: 'work_item', category: 'relationship', label: 'Work Item', supportsOptions: false, supportsFormula: false, defaultOutput: 'string' },
  attachment: { type: 'attachment', category: 'file', label: 'Attachment', supportsOptions: false, supportsFormula: false, defaultOutput: 'json' },
  image: { type: 'image', category: 'file', label: 'Image', supportsOptions: false, supportsFormula: false, defaultOutput: 'json' },
  formula: { type: 'formula', category: 'calculated', label: 'Formula', supportsOptions: false, supportsFormula: true, defaultOutput: 'number' },
  calculated_number: { type: 'calculated_number', category: 'calculated', label: 'Calculated number', supportsOptions: false, supportsFormula: true, defaultOutput: 'number' },
  calculated_currency: { type: 'calculated_currency', category: 'calculated', label: 'Calculated currency', supportsOptions: false, supportsFormula: true, defaultOutput: 'number' },
  repeatable_table: {
    type: 'repeatable_table',
    category: 'advanced',
    label: 'Repeatable Table',
    supportsOptions: false,
    supportsFormula: false,
    defaultOutput: 'json',
  },
};

export function isCalculatedFieldType(type: FieldType): boolean {
  return FIELD_TYPE_REGISTRY[type].category === 'calculated';
}