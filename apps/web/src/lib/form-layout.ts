import { FieldPlacementSchema, FormVersionSchema } from '@wurqi/shared';

export interface CatalogueFieldOptions {
  id: string;
  options?: { value: string; label: string; sortOrder?: number }[];
}

/** Attach option lists from the field catalogue so preview matches the Fields page. */
export function enrichSchemaWithCatalogueOptions(
  schema: FormVersionSchema,
  catalogue: CatalogueFieldOptions[],
): FormVersionSchema {
  if (!catalogue.length) return schema;
  const optionsByFieldId = new Map(
    catalogue.map((f) => [
      f.id,
      (f.options ?? []).map((o, i) => ({
        value: o.value,
        label: o.label,
        sortOrder: o.sortOrder ?? i,
      })),
    ]),
  );

  return {
    ...schema,
    fields: schema.fields.map((placement) => {
      const options = optionsByFieldId.get(placement.fieldId);
      if (!options?.length) return placement;
      return { ...placement, options };
    }),
  };
}

export function fieldsInColumn(
  fields: FieldPlacementSchema[],
  sectionId: string,
  columnIndex: number,
): FieldPlacementSchema[] {
  return fields
    .filter((f) => f.sectionId === sectionId && f.columnIndex === columnIndex)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function clampColumnIndex(columnIndex: number, columns: 1 | 2 | 3): number {
  return Math.min(Math.max(0, columnIndex), columns - 1);
}