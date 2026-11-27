import { FieldType, HOUSEHOLD_EXPENSE_EXAMPLE_ROWS, householdExpensesTableConfig } from '@wurqi/shared';
import { MemoryField, MemoryStore } from './memory-store';

/** Fixed IDs for predictable demo / documentation */
export const DEMO_TENANT_ID = '00000000-0000-4000-8000-000000000010';

export const SYSTEM_FIELD_IDS = {
  projectName: '10000000-0000-4000-8000-000000000001',
  developmentHours: '10000000-0000-4000-8000-000000000002',
  hourlyRate: '10000000-0000-4000-8000-000000000003',
  additionalCost: '10000000-0000-4000-8000-000000000004',
  totalBudget: '10000000-0000-4000-8000-000000000005',
  priority: '10000000-0000-4000-8000-000000000006',
  notes: '10000000-0000-4000-8000-000000000007',
  monthlyExpenses: '10000000-0000-4000-8000-000000000008',
} as const;

export const SYSTEM_FORM_ID = '20000000-0000-4000-8000-000000000001';
export const SYSTEM_FORM_VERSION_ID = '20000000-0000-4000-8000-000000000002';
export const SYSTEM_SECTION_ID = '20000000-0000-4000-8000-000000000003';
export const HOUSEHOLD_FORM_ID = '20000000-0000-4000-8000-000000000011';
export const HOUSEHOLD_FORM_VERSION_ID = '20000000-0000-4000-8000-000000000012';
export const HOUSEHOLD_SECTION_ID = '20000000-0000-4000-8000-000000000013';
export const HOUSEHOLD_PLACEMENT_ID = '40000000-0000-4000-8000-000000000011';

export function seedSystemData(store: MemoryStore): void {
  const now = new Date();

  const fields: MemoryField[] = [
    {
      id: SYSTEM_FIELD_IDS.projectName,
      tenantId: null,
      ownership: 'system' as const,
      fieldKey: 'project_name',
      fieldType: 'text' as FieldType,
      label: 'Project name',
      description: 'Name of the project or initiative',
      helpText: null,
      config: {},
      status: 'active' as const,
      isProtected: true,
      options: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: SYSTEM_FIELD_IDS.developmentHours,
      tenantId: null,
      ownership: 'system' as const,
      fieldKey: 'development_hours',
      fieldType: 'number' as FieldType,
      label: 'Development hours',
      helpText: null,
      description: null,
      config: { min: 0 },
      status: 'active' as const,
      isProtected: true,
      options: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: SYSTEM_FIELD_IDS.hourlyRate,
      tenantId: null,
      ownership: 'system' as const,
      fieldKey: 'hourly_rate',
      fieldType: 'currency' as FieldType,
      label: 'Hourly rate',
      description: null,
      helpText: null,
      config: { currencyCode: 'GBP' },
      status: 'active' as const,
      isProtected: true,
      options: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: SYSTEM_FIELD_IDS.additionalCost,
      tenantId: null,
      ownership: 'system' as const,
      fieldKey: 'additional_cost',
      fieldType: 'currency' as FieldType,
      label: 'Additional cost',
      description: null,
      helpText: null,
      config: {},
      status: 'active' as const,
      isProtected: true,
      options: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: SYSTEM_FIELD_IDS.totalBudget,
      tenantId: null,
      ownership: 'system' as const,
      fieldKey: 'total_budget',
      fieldType: 'calculated_currency' as FieldType,
      label: 'Total budget',
      description: 'Calculated from hours, rate and additional cost',
      helpText: null,
      config: {},
      status: 'active' as const,
      isProtected: true,
      options: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: SYSTEM_FIELD_IDS.priority,
      tenantId: null,
      ownership: 'system' as const,
      fieldKey: 'priority',
      fieldType: 'dropdown' as FieldType,
      label: 'Priority',
      description: null,
      helpText: null,
      config: {},
      status: 'active' as const,
      isProtected: true,
      options: [
        { id: '30000000-0000-4000-8000-000000000001', value: 'low', label: 'Low', sortOrder: 0 },
        { id: '30000000-0000-4000-8000-000000000002', value: 'medium', label: 'Medium', sortOrder: 1 },
        { id: '30000000-0000-4000-8000-000000000003', value: 'high', label: 'High', sortOrder: 2 },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: SYSTEM_FIELD_IDS.notes,
      tenantId: null,
      ownership: 'system' as const,
      fieldKey: 'notes',
      fieldType: 'textarea' as FieldType,
      label: 'Notes',
      description: null,
      helpText: null,
      config: {},
      status: 'active' as const,
      isProtected: true,
      options: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: SYSTEM_FIELD_IDS.monthlyExpenses,
      tenantId: null,
      ownership: 'system' as const,
      fieldKey: 'monthly_expenses',
      fieldType: 'repeatable_table' as FieldType,
      label: 'Repeatable Table',
      description: 'Repeatable expense lines with a calculated grand total',
      helpText: null,
      config: { table: householdExpensesTableConfig() },
      status: 'active' as const,
      isProtected: true,
      options: [],
      createdAt: now,
      updatedAt: now,
    },
  ];

  for (const f of fields) store.upsertField(f);

  store.upsertForm({
    id: SYSTEM_FORM_ID,
    tenantId: null,
    ownership: 'system',
    slug: 'project-budget',
    status: 'active',
    activeVersionId: SYSTEM_FORM_VERSION_ID,
    createdAt: now,
    updatedAt: now,
  });

  const placementIds = {
    projectName: '40000000-0000-4000-8000-000000000001',
    hours: '40000000-0000-4000-8000-000000000002',
    rate: '40000000-0000-4000-8000-000000000003',
    additional: '40000000-0000-4000-8000-000000000004',
    total: '40000000-0000-4000-8000-000000000005',
    priority: '40000000-0000-4000-8000-000000000006',
    notes: '40000000-0000-4000-8000-000000000007',
  };

  store.upsertVersion({
    id: SYSTEM_FORM_VERSION_ID,
    formId: SYSTEM_FORM_ID,
    versionNumber: 1,
    status: 'published',
    settings: {
      name: 'Project budget (system)',
      description: 'Pre-built system form demonstrating system fields, sections and formulas.',
      submitButtonLabel: 'Save budget',
      allowSaveDraft: true,
      successMessage: 'Budget saved successfully.',
    },
    publishedAt: now,
    publishedBy: null,
    sections: [
      {
        id: SYSTEM_SECTION_ID,
        title: 'Budget details',
        description: 'Enter hours and rates; total is calculated automatically.',
        sortOrder: 0,
        layout: { columns: 2 },
      },
    ],
    placements: [
      {
        id: placementIds.projectName,
        sectionId: SYSTEM_SECTION_ID,
        fieldId: SYSTEM_FIELD_IDS.projectName,
        sortOrder: 0,
        columnIndex: 0,
        columnSpan: 2,
        placementConfig: { required: true, placeholder: 'e.g. Customer portal' },
      },
      {
        id: placementIds.hours,
        sectionId: SYSTEM_SECTION_ID,
        fieldId: SYSTEM_FIELD_IDS.developmentHours,
        sortOrder: 1,
        columnIndex: 0,
        columnSpan: 1,
        placementConfig: { required: true, defaultValue: 120 },
      },
      {
        id: placementIds.rate,
        sectionId: SYSTEM_SECTION_ID,
        fieldId: SYSTEM_FIELD_IDS.hourlyRate,
        sortOrder: 2,
        columnIndex: 1,
        columnSpan: 1,
        placementConfig: { required: true, defaultValue: 50 },
      },
      {
        id: placementIds.additional,
        sectionId: SYSTEM_SECTION_ID,
        fieldId: SYSTEM_FIELD_IDS.additionalCost,
        sortOrder: 3,
        columnIndex: 0,
        columnSpan: 1,
        placementConfig: { defaultValue: 500 },
      },
      {
        id: placementIds.total,
        sectionId: SYSTEM_SECTION_ID,
        fieldId: SYSTEM_FIELD_IDS.totalBudget,
        sortOrder: 4,
        columnIndex: 1,
        columnSpan: 1,
        placementConfig: { readOnly: true },
        formula: {
          expression: '(development_hours * hourly_rate) + additional_cost',
          parsedAst: null,
          dependencies: ['development_hours', 'hourly_rate', 'additional_cost'],
          outputType: 'number',
          precision: 2,
        },
      },
      {
        id: placementIds.priority,
        sectionId: SYSTEM_SECTION_ID,
        fieldId: SYSTEM_FIELD_IDS.priority,
        sortOrder: 5,
        columnIndex: 0,
        columnSpan: 1,
        placementConfig: {},
      },
      {
        id: placementIds.notes,
        sectionId: SYSTEM_SECTION_ID,
        fieldId: SYSTEM_FIELD_IDS.notes,
        sortOrder: 6,
        columnIndex: 0,
        columnSpan: 2,
        placementConfig: {
          validation: {
            visibilityRule: { fieldKey: 'priority', operator: 'eq', value: 'high' },
            requiredWhen: { fieldKey: 'priority', operator: 'eq', value: 'high' },
          },
        },
      },
    ],
    createdAt: now,
    updatedAt: now,
  });

  const householdTable = householdExpensesTableConfig();
  store.upsertForm({
    id: HOUSEHOLD_FORM_ID,
    tenantId: null,
    ownership: 'system',
    slug: 'monthly-household-expenses',
    status: 'active',
    activeVersionId: HOUSEHOLD_FORM_VERSION_ID,
    createdAt: now,
    updatedAt: now,
  });
  store.upsertVersion({
    id: HOUSEHOLD_FORM_VERSION_ID,
    formId: HOUSEHOLD_FORM_ID,
    versionNumber: 1,
    status: 'published',
    settings: {
      name: 'Monthly household expenses',
      description: 'Enter expense lines in a repeatable table. The grand total is calculated from the Amount column.',
      submitButtonLabel: 'Save expenses',
      allowSaveDraft: true,
      successMessage: 'Expenses saved.',
    },
    publishedAt: now,
    publishedBy: null,
    sections: [
      {
        id: HOUSEHOLD_SECTION_ID,
        title: 'Household expenses',
        description: 'Add, edit or remove rows. The grand total updates automatically.',
        sortOrder: 0,
        layout: { columns: 1 },
      },
    ],
    placements: [
      {
        id: HOUSEHOLD_PLACEMENT_ID,
        sectionId: HOUSEHOLD_SECTION_ID,
        fieldId: SYSTEM_FIELD_IDS.monthlyExpenses,
        sortOrder: 0,
        columnIndex: 0,
        columnSpan: 1,
        placementConfig: {
          labelOverride: 'Repeatable Table',
          table: householdTable,
          defaultValue: { rows: HOUSEHOLD_EXPENSE_EXAMPLE_ROWS },
        },
      },
    ],
    createdAt: now,
    updatedAt: now,
  });
}