import { arrayMove } from '@dnd-kit/sortable';
import { defaultRepeatableTableConfig, FieldPlacementSchema, FormVersionSchema, parseRepeatableTableConfig } from '@wurqi/shared';
import { clampColumnIndex, fieldsInColumn } from '@/lib/form-layout';

export { fieldsInColumn, clampColumnIndex };

function replaceColumn(
  fields: FieldPlacementSchema[],
  sectionId: string,
  columnIndex: number,
  columnFields: FieldPlacementSchema[],
): FieldPlacementSchema[] {
  const reindexed = columnFields.map((f, i) => ({ ...f, sortOrder: i }));
  const others = fields.filter((f) => !(f.sectionId === sectionId && f.columnIndex === columnIndex));
  return [...others, ...reindexed];
}

export function createPlacement(params: {
  schema: FormVersionSchema;
  customField: {
    id: string;
    fieldKey: string;
    fieldType: string;
    label: string;
    options?: { value: string; label: string; sortOrder?: number }[];
    config?: Record<string, unknown>;
  };
  sectionId: string;
  columnIndex: number;
  insertBeforePlacementId?: string;
}): { schema: FormVersionSchema; placementId: string } {
  const { schema, customField, sectionId, columnIndex, insertBeforePlacementId } = params;
  const section = schema.sections.find((s) => s.id === sectionId);
  const col = section ? clampColumnIndex(columnIndex, section.layout.columns) : 0;

  const columnFields = fieldsInColumn(schema.fields, sectionId, col);
  const placementId = crypto.randomUUID();

  let insertIndex = columnFields.length;
  if (insertBeforePlacementId) {
    const found = columnFields.findIndex((f) => f.id === insertBeforePlacementId);
    if (found >= 0) insertIndex = found;
  }

  const optionList = customField.options?.length
    ? customField.options.map((o, i) => ({
        value: o.value,
        label: o.label,
        sortOrder: o.sortOrder ?? i,
      }))
    : undefined;

  const newPlacement: FieldPlacementSchema = {
    id: placementId,
    sectionId,
    fieldId: customField.id,
    fieldKey: customField.fieldKey,
    fieldType: customField.fieldType as FieldPlacementSchema['fieldType'],
    sortOrder: insertIndex,
    columnIndex: col,
    columnSpan: 1,
    labelOverride: customField.label,
    ...(optionList?.length ? { options: optionList } : {}),
    ...(customField.fieldType === 'repeatable_table'
      ? {
          table: parseRepeatableTableConfig(customField.config?.table) ?? defaultRepeatableTableConfig(),
          columnSpan: section?.layout.columns ?? 1,
        }
      : {}),
  };

  const updatedColumn = [...columnFields];
  updatedColumn.splice(insertIndex, 0, newPlacement);

  return {
    schema: {
      ...schema,
      fields: replaceColumn(schema.fields, sectionId, col, updatedColumn),
    },
    placementId,
  };
}

export function movePlacement(params: {
  schema: FormVersionSchema;
  placementId: string;
  sectionId: string;
  columnIndex: number;
  overPlacementId?: string;
}): FormVersionSchema {
  const { schema, placementId, sectionId, columnIndex, overPlacementId } = params;
  const moving = schema.fields.find((f) => f.id === placementId);
  if (!moving) return schema;

  const section = schema.sections.find((s) => s.id === sectionId);
  const col = section ? clampColumnIndex(columnIndex, section.layout.columns) : 0;

  const sameColumn = moving.sectionId === sectionId && moving.columnIndex === col;

  if (sameColumn && overPlacementId && overPlacementId !== placementId) {
    const columnFields = fieldsInColumn(schema.fields, sectionId, col);
    const oldIndex = columnFields.findIndex((f) => f.id === placementId);
    const newIndex = columnFields.findIndex((f) => f.id === overPlacementId);
    if (oldIndex < 0 || newIndex < 0) return schema;
    const reordered = arrayMove(columnFields, oldIndex, newIndex);
    return { ...schema, fields: replaceColumn(schema.fields, sectionId, col, reordered) };
  }

  const rest = schema.fields.filter((f) => f.id !== placementId);
  const targetColumn = fieldsInColumn(rest, sectionId, col);

  let insertIndex = targetColumn.length;
  if (overPlacementId) {
    const found = targetColumn.findIndex((f) => f.id === overPlacementId);
    if (found >= 0) insertIndex = found;
  }

  const updated: FieldPlacementSchema = { ...moving, sectionId, columnIndex: col };
  const newColumn = [...targetColumn];
  newColumn.splice(insertIndex, 0, updated);

  let nextFields = replaceColumn(rest, sectionId, col, newColumn);

  if (!sameColumn) {
    const oldColumn = fieldsInColumn(nextFields, moving.sectionId, moving.columnIndex);
    nextFields = replaceColumn(nextFields, moving.sectionId, moving.columnIndex, oldColumn);
  }

  return { ...schema, fields: nextFields };
}

export function removeSection(schema: FormVersionSchema, sectionId: string): FormVersionSchema {
  if (schema.sections.length <= 1) return schema;
  return {
    ...schema,
    sections: schema.sections
      .filter((s) => s.id !== sectionId)
      .map((s, i) => ({ ...s, sortOrder: i })),
    fields: schema.fields.filter((f) => f.sectionId !== sectionId),
  };
}

export function removePlacement(schema: FormVersionSchema, placementId: string): FormVersionSchema {
  const placement = schema.fields.find((f) => f.id === placementId);
  if (!placement) return schema;

  const rest = schema.fields.filter((f) => f.id !== placementId);
  const columnFields = fieldsInColumn(rest, placement.sectionId, placement.columnIndex);
  const reindexed = columnFields.map((f, i) => ({ ...f, sortOrder: i }));

  return {
    ...schema,
    fields: replaceColumn(rest, placement.sectionId, placement.columnIndex, reindexed),
  };
}