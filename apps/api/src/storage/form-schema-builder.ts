import { FieldPlacementSchema, FormSectionSchema, FormSettings, FormVersionSchema, parseRepeatableTableConfig } from '@wurqi/shared';
import { MemoryStore } from './memory-store';

export function buildFormVersionSchema(store: MemoryStore, versionId: string): FormVersionSchema {
  const version = store.getVersion(versionId);
  if (!version) throw new Error('VERSION_NOT_FOUND');

  const settings = version.settings as unknown as FormSettings;
  const sections: FormSectionSchema[] = [...version.sections]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((s) => ({
      id: s.id,
      title: s.title,
      description: s.description ?? undefined,
      sortOrder: s.sortOrder,
      layout: { columns: s.layout.columns },
    }));

  const fields: FieldPlacementSchema[] = [...version.placements]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((pf) => {
      const field = store.getField(pf.fieldId);
      if (!field) throw new Error(`FIELD_NOT_FOUND:${pf.fieldId}`);
      const cfg = pf.placementConfig ?? {};
      return {
        id: pf.id,
        sectionId: pf.sectionId,
        fieldId: pf.fieldId,
        fieldKey: field.fieldKey,
        fieldType: field.fieldType,
        sortOrder: pf.sortOrder,
        columnIndex: pf.columnIndex,
        columnSpan: pf.columnSpan,
        labelOverride: (cfg.labelOverride as string) ?? field.label,
        descriptionOverride: cfg.descriptionOverride as string | undefined,
        placeholder: cfg.placeholder as string | undefined,
        required: cfg.required as boolean | undefined,
        readOnly: (cfg.readOnly as boolean | undefined) ?? field.fieldType.startsWith('calculated'),
        defaultValue: cfg.defaultValue,
        validation: cfg.validation as Record<string, unknown> | undefined,
        formulaExpression: pf.formula?.expression,
        formulaOutputType: pf.formula?.outputType,
        formulaPrecision: pf.formula?.precision ?? undefined,
        options: field.options
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((o) => ({ value: o.value, label: o.label, sortOrder: o.sortOrder })),
        table: parseRepeatableTableConfig(cfg.table),
      };
    });

  return {
    formId: version.formId,
    versionId: version.id,
    versionNumber: version.versionNumber,
    status: version.status,
    settings,
    sections,
    fields,
    publishedAt: version.publishedAt?.toISOString(),
  };
}