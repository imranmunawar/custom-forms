import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CustomFormVersionEntity } from '../entities/custom-form-version.entity';
import { FieldPlacementSchema, FormSectionSchema, FormSettings, FormVersionSchema, parseRepeatableTableConfig } from '@wurqi/shared';

@Injectable()
export class FormSchemaService {
  constructor(
    @InjectRepository(CustomFormVersionEntity)
    private readonly versions: Repository<CustomFormVersionEntity>,
  ) {}

  async loadVersionSchema(versionId: string): Promise<FormVersionSchema> {
    const version = await this.versions.findOne({
      where: { id: versionId },
      relations: ['sections', 'fields', 'fields.field', 'fields.field.options', 'fields.formula'],
    });
    if (!version) throw new Error('VERSION_NOT_FOUND');

    const settings = version.settings as unknown as FormSettings;
    const sections: FormSectionSchema[] = (version.sections ?? [])
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((s) => ({
        id: s.id,
        title: s.title,
        description: s.description ?? undefined,
        sortOrder: s.sortOrder,
        layout: { columns: s.layout?.columns ?? 1 },
      }));

    const fields: FieldPlacementSchema[] = (version.fields ?? [])
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((pf) => {
        const cfg = pf.placementConfig ?? {};
        const field = pf.field;
        return {
          id: pf.id,
          sectionId: pf.sectionId,
          fieldId: pf.fieldId,
          fieldKey: field.fieldKey,
          fieldType: field.fieldType,
          sortOrder: pf.sortOrder,
          columnIndex: pf.columnIndex,
          columnSpan: pf.columnSpan,
          labelOverride: cfg.labelOverride as string | undefined,
          descriptionOverride: cfg.descriptionOverride as string | undefined,
          placeholder: cfg.placeholder as string | undefined,
          required: cfg.required as boolean | undefined,
          readOnly: cfg.readOnly as boolean | undefined,
          defaultValue: cfg.defaultValue,
          validation: cfg.validation as Record<string, unknown> | undefined,
          formulaExpression: pf.formula?.expression,
          formulaOutputType: pf.formula?.outputType,
          formulaPrecision: pf.formula?.precision ?? undefined,
          options: field.options
            ?.sort((a, b) => a.sortOrder - b.sortOrder)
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
}