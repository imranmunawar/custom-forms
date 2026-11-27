import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Repository } from 'typeorm';
import { CustomFormEntity } from '../entities/custom-form.entity';
import { CustomFormVersionEntity } from '../entities/custom-form-version.entity';
import { CustomFormSectionEntity } from '../entities/custom-form-section.entity';
// section entity used in create() and saveDraft transactions
import { CustomFormFieldEntity } from '../entities/custom-form-field.entity';
import { CustomFormulaEntity } from '../entities/custom-formula.entity';
import { CreateFormDto, SaveDraftVersionDto, UpdateFormDto } from './dto/form-builder.dto';
import { canManageSystemFields, canManageTenantFields, RequestContext } from '../security/request-context';
import { AuditService } from '../audit/audit.service';
import { FormulasService } from '../formulas/formulas.service';
import { FormSchemaService } from './form-schema.service';
import { buildFormulaAllowedKeys, FieldPlacementSchema, isCalculatedFieldType } from '@wurqi/shared';
import { CustomFieldEntity } from '../entities/custom-field.entity';

@Injectable()
export class CustomFormsDbService {
  constructor(
    @InjectRepository(CustomFormEntity) private readonly forms: Repository<CustomFormEntity>,
    @InjectRepository(CustomFormVersionEntity) private readonly versions: Repository<CustomFormVersionEntity>,
    private readonly dataSource: DataSource,
    private readonly audit: AuditService,
    private readonly formulas: FormulasService,
    private readonly schema: FormSchemaService,
  ) {}

  async list(ctx: RequestContext) {
    const qb = this.forms.createQueryBuilder('f');
    qb.where('(f.ownership = :sys) OR f.tenant_id = :tenant', { sys: 'system', tenant: ctx.tenantId });
    const rows = await qb.orderBy('f.created_at', 'DESC').getMany();
    return Promise.all(rows.map((form) => this.toListRow(form)));
  }

  async get(ctx: RequestContext, formId: string) {
    const form = await this.assertFormAccess(ctx, formId);
    return this.toListRow(form);
  }

  async update(ctx: RequestContext, formId: string, dto: UpdateFormDto) {
    const form = await this.assertFormAccess(ctx, formId);
    if (form.ownership === 'system') throw new ForbiddenException('System forms cannot be updated');

    if (dto.slug !== undefined && dto.slug !== form.slug) {
      const tenantWhere = form.tenantId === null ? IsNull() : form.tenantId;
      const existing = await this.forms.findOne({
        where: { slug: dto.slug, tenantId: tenantWhere, ownership: form.ownership },
      });
      if (existing && existing.id !== form.id) throw new BadRequestException('Form slug already exists');
      await this.forms.update(formId, { slug: dto.slug });
      form.slug = dto.slug;
    }

    if (dto.status !== undefined) {
      const nextStatus = dto.status === 'active' ? (form.activeVersionId ? 'active' : 'draft') : dto.status;
      await this.forms.update(formId, { status: nextStatus });
      form.status = nextStatus;
    }

    if (dto.name !== undefined) {
      await this.setFormDisplayName(formId, dto.name);
    }

    this.audit.record({
      actorId: ctx.userId,
      tenantId: ctx.tenantId,
      action: 'custom_form.update',
      resourceType: 'custom_form',
      resourceId: formId,
    });

    return this.toListRow(form);
  }

  private async toListRow(form: CustomFormEntity) {
    return {
      id: form.id,
      slug: form.slug,
      name: await this.resolveFormDisplayName(form),
      status: form.status,
      ownership: form.ownership,
      activeVersionId: form.activeVersionId,
    };
  }

  private settingsName(settings: unknown): string | null {
    if (!settings || typeof settings !== 'object') return null;
    const name = (settings as { name?: unknown }).name;
    return typeof name === 'string' && name.trim() ? name : null;
  }

  private async resolveFormDisplayName(form: CustomFormEntity): Promise<string> {
    const draft = await this.versions.findOne({
      where: { formId: form.id, status: 'draft' },
      order: { versionNumber: 'DESC' },
    });
    const fromDraft = draft ? this.settingsName(draft.settings) : null;
    if (fromDraft) return fromDraft;
    if (form.activeVersionId) {
      const published = await this.versions.findOne({ where: { id: form.activeVersionId } });
      const fromPublished = published ? this.settingsName(published.settings) : null;
      if (fromPublished) return fromPublished;
    }
    return form.slug;
  }

  private async setFormDisplayName(formId: string, name: string) {
    const draft = await this.versions.findOne({ where: { formId, status: 'draft' }, order: { versionNumber: 'DESC' } });
    if (draft) {
      draft.settings = { ...(draft.settings as Record<string, unknown>), name };
      await this.versions.save(draft);
      return;
    }
    const form = await this.forms.findOne({ where: { id: formId } });
    if (form?.activeVersionId) {
      const version = await this.versions.findOne({ where: { id: form.activeVersionId } });
      if (version) {
        version.settings = { ...(version.settings as Record<string, unknown>), name };
        await this.versions.save(version);
      }
    }
  }

  async create(ctx: RequestContext, dto: CreateFormDto) {
    if (dto.ownership === 'system' && !canManageSystemFields(ctx)) throw new ForbiddenException();
    if (dto.ownership === 'tenant' && !canManageTenantFields(ctx)) throw new ForbiddenException();
    const tenantId = dto.ownership === 'tenant' ? ctx.tenantId : null;

    const form = await this.forms.save(
      this.forms.create({
        tenantId,
        ownership: dto.ownership,
        slug: dto.slug,
        status: 'draft',
      }),
    );

    const version = await this.versions.save(
      this.versions.create({
        formId: form.id,
        versionNumber: 1,
        status: 'draft',
        settings: {
          name: dto.name,
          description: dto.description,
          submitButtonLabel: 'Submit',
          allowSaveDraft: true,
        },
      }),
    );

    await this.dataSource.getRepository(CustomFormSectionEntity).save({
      versionId: version.id,
      title: 'Section 1',
      description: null,
      sortOrder: 0,
      layout: { columns: 1 },
    });

    await this.forms.update(form.id, { activeVersionId: null });

    this.audit.record({
      actorId: ctx.userId,
      tenantId: ctx.tenantId,
      action: 'custom_form.create',
      resourceType: 'custom_form',
      resourceId: form.id,
    });

    return { form, draftVersionId: version.id };
  }

  async getDraftVersion(ctx: RequestContext, formId: string) {
    const form = await this.assertFormAccess(ctx, formId);
    const draft = await this.versions.findOne({
      where: { formId, status: 'draft' },
      order: { versionNumber: 'DESC' },
    });
    if (!draft) throw new NotFoundException('No draft version');
    return this.schema.loadVersionSchema(draft.id);
  }

  async saveDraft(ctx: RequestContext, formId: string, dto: SaveDraftVersionDto) {
    await this.assertFormAccess(ctx, formId);
    let draft = await this.versions.findOne({ where: { formId, status: 'draft' } });
    if (!draft) {
      const latest = await this.versions.findOne({ where: { formId }, order: { versionNumber: 'DESC' } });
      const next = (latest?.versionNumber ?? 0) + 1;
      draft = await this.versions.save(
        this.versions.create({ formId, versionNumber: next, status: 'draft', settings: dto.settings }),
      );
    } else if (draft.status !== 'draft') {
      throw new BadRequestException('Cannot modify non-draft version');
    }

    if (dto.expectedVersionNumber && draft.versionNumber !== dto.expectedVersionNumber) {
      throw new BadRequestException('Stale draft version');
    }

    const fieldRepo = this.dataSource.getRepository(CustomFieldEntity);
    const placementSchemas: FieldPlacementSchema[] = [];
    for (const p of dto.fields) {
      const customField = await fieldRepo.findOne({ where: { id: p.fieldId } });
      if (!customField) throw new BadRequestException(`Unknown field ${p.fieldId}`);
      placementSchemas.push({
        id: p.id ?? crypto.randomUUID(),
        sectionId: p.sectionId ?? '',
        fieldId: p.fieldId,
        fieldKey: customField.fieldKey,
        fieldType: customField.fieldType as FieldPlacementSchema['fieldType'],
        sortOrder: p.sortOrder,
        columnIndex: p.columnIndex,
        columnSpan: p.columnSpan,
      });
    }
    const formulaKeys = new Set(buildFormulaAllowedKeys(placementSchemas));

    await this.dataSource.transaction(async (manager) => {
      draft!.settings = dto.settings;
      await manager.save(draft!);
      await manager.delete(CustomFormFieldEntity, { versionId: draft!.id });
      await manager.delete(CustomFormSectionEntity, { versionId: draft!.id });

      const sectionMap = new Map<string, string>();
      for (const s of dto.sections) {
        const sec = manager.create(CustomFormSectionEntity, {
          versionId: draft!.id,
          title: s.title,
          description: s.description ?? null,
          sortOrder: s.sortOrder,
          layout: { columns: s.columns },
        });
        const saved = await manager.save(sec);
        sectionMap.set(s.id ?? saved.id, saved.id);
      }

      const txFieldRepo = manager.getRepository(CustomFieldEntity);

      for (const p of dto.fields) {
        const sectionId = p.sectionId ? sectionMap.get(p.sectionId) : [...sectionMap.values()][0];
        if (!sectionId) throw new BadRequestException('Section required');

        const customField = await txFieldRepo.findOne({ where: { id: p.fieldId } });
        if (!customField) throw new BadRequestException(`Unknown field ${p.fieldId}`);

        const placement = manager.create(CustomFormFieldEntity, {
          versionId: draft!.id,
          sectionId,
          fieldId: p.fieldId,
          sortOrder: p.sortOrder,
          columnIndex: p.columnIndex,
          columnSpan: p.columnSpan,
          placementConfig: p.placementConfig ?? {},
        });
        const savedPlacement = await manager.save(placement);

        if (p.formulaExpression || isCalculatedFieldType(customField.fieldType)) {
          const expr = p.formulaExpression ?? '';
          const validation = await this.formulas.validateExpression(expr, formulaKeys);
          await manager.save(
            manager.create(CustomFormulaEntity, {
              formFieldId: savedPlacement.id,
              expression: expr,
              parsedAst: validation.ast as unknown as Record<string, unknown>,
              dependencies: validation.dependencies,
              precision: p.formulaPrecision ?? null,
              outputType: 'number',
            }),
          );
        }
      }
    });

    return this.schema.loadVersionSchema(draft.id);
  }

  async publish(ctx: RequestContext, formId: string) {
    const form = await this.assertFormAccess(ctx, formId);
    const draft = await this.versions.findOne({ where: { formId, status: 'draft' } });
    if (!draft) throw new NotFoundException('Draft not found');

    const schema = await this.schema.loadVersionSchema(draft.id);
    await this.formulas.validateFormFormulaGraph(schema);

    const published = await this.dataSource.transaction(async (manager) => {
      await manager.update(CustomFormVersionEntity, draft.id, {
        status: 'published',
        publishedAt: new Date(),
        publishedBy: ctx.userId,
      });
      await manager.update(CustomFormEntity, formId, {
        status: 'active',
        activeVersionId: draft.id,
      });
      return draft;
    });

    this.audit.record({
      actorId: ctx.userId,
      tenantId: ctx.tenantId,
      action: 'custom_form.publish',
      resourceType: 'custom_form_version',
      resourceId: published.id,
    });

    return this.schema.loadVersionSchema(published.id);
  }

  async createDraftFromPublished(ctx: RequestContext, formId: string) {
    await this.assertFormAccess(ctx, formId);
    const published = await this.versions.findOne({
      where: { formId, status: 'published' },
      order: { versionNumber: 'DESC' },
    });
    if (!published) throw new NotFoundException('No published version');

    const existingDraft = await this.versions.findOne({ where: { formId, status: 'draft' } });
    if (existingDraft) return this.schema.loadVersionSchema(existingDraft.id);

    const schema = await this.schema.loadVersionSchema(published.id);
    const nextVersion = published.versionNumber + 1;
    const draft = await this.versions.save(
      this.versions.create({
        formId,
        versionNumber: nextVersion,
        status: 'draft',
        settings: { ...(schema.settings as unknown as Record<string, unknown>) },
      }),
    );

    return this.saveDraft(ctx, formId, {
      settings: { ...(schema.settings as unknown as Record<string, unknown>) },
      sections: schema.sections.map((s) => ({
        id: s.id,
        title: s.title,
        description: s.description,
        sortOrder: s.sortOrder,
        columns: s.layout.columns,
      })),
      fields: schema.fields.map((f) => ({
        sectionId: f.sectionId,
        fieldId: f.fieldId,
        sortOrder: f.sortOrder,
        columnIndex: f.columnIndex,
        columnSpan: f.columnSpan,
        placementConfig: {
          labelOverride: f.labelOverride,
          descriptionOverride: f.descriptionOverride,
          placeholder: f.placeholder,
          required: f.required,
          readOnly: f.readOnly,
          defaultValue: f.defaultValue,
          validation: f.validation,
          ...(f.table ? { table: f.table } : {}),
        },
        formulaExpression: f.formulaExpression,
        formulaPrecision: f.formulaPrecision,
      })),
    });
  }

  private async assertFormAccess(ctx: RequestContext, formId: string): Promise<CustomFormEntity> {
    const form = await this.forms.findOne({ where: { id: formId } });
    if (!form) throw new NotFoundException('Form not found');
    if (form.ownership === 'system') return form;
    if (form.tenantId !== ctx.tenantId) throw new ForbiddenException();
    if (form.ownership === 'tenant' && !canManageTenantFields(ctx)) throw new ForbiddenException();
    return form;
  }
}