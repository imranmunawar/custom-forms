import { FieldType, FormVersionStatus } from './field-types';
import { RepeatableTableConfig } from './repeatable-table';

export interface FormSettings {
  name: string;
  description?: string;
  icon?: string;
  category?: string;
  submitButtonLabel?: string;
  allowSaveDraft?: boolean;
  successMessage?: string;
  errorMessage?: string;
}

export interface SectionLayout {
  columns: 1 | 2 | 3;
}

export interface FormSectionSchema {
  id: string;
  title: string;
  description?: string;
  sortOrder: number;
  layout: SectionLayout;
}

export interface FieldPlacementSchema {
  id: string;
  sectionId: string;
  fieldId: string;
  fieldKey: string;
  fieldType: FieldType;
  sortOrder: number;
  columnIndex: number;
  columnSpan: number;
  labelOverride?: string;
  descriptionOverride?: string;
  placeholder?: string;
  required?: boolean;
  readOnly?: boolean;
  defaultValue?: unknown;
  validation?: Record<string, unknown>;
  formulaExpression?: string;
  formulaOutputType?: string;
  formulaPrecision?: number;
  options?: { value: string; label: string; sortOrder: number }[];
  /** Versioned configuration for a repeatable table placement. */
  table?: RepeatableTableConfig;
}

export interface FormVersionSchema {
  formId: string;
  versionId: string;
  versionNumber: number;
  status: FormVersionStatus;
  settings: FormSettings;
  sections: FormSectionSchema[];
  fields: FieldPlacementSchema[];
  publishedAt?: string;
}

export interface RuntimeFormResponse {
  schema: FormVersionSchema;
  isPreview: boolean;
}