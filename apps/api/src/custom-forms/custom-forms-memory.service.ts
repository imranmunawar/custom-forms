import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateFormDto, SaveDraftVersionDto, UpdateFormDto } from './dto/form-builder.dto';
import { canManageSystemFields, canManageTenantFields, RequestContext } from '../security/request-context';
import { AuditService } from '../audit/audit.service';
import { FormulasService } from '../formulas/formulas.service';
import { FormSchemaMemoryService } from './form-schema-memory.service';
import { buildFormulaAllowedKeys, FieldPlacementSchema, isCalculatedFieldType } from '@wurqi/shared';
import { MemoryForm, MemoryStore, MemoryVersion } from '../storage/memory-store';

@Injectable()
export class CustomFormsMemoryService {
  constructor(
    private readonly store: MemoryStore,
    private readonly audit: AuditService,
    private readonly formulas: FormulasService,
    private readonly schema: FormSchemaMemoryService,
  ) {}

  async list(ctx: RequestContext) {
    return this.store.listFormsForTenant(ctx.tenantId).map((form) => this.toListRow(form));
  }

  async get(ctx: RequestContext, formId: string) {
    const form = await this.assertFormAccess(ctx, formId);
    return this.toListRow(form);
  }

  async update(ctx: RequestContext, formId: string, dto: UpdateFormDto) {
    const form = await this.assertFormAccess(ctx, formId);
    if (form.ownership === 'system') throw new ForbiddenException('System forms cannot be updated');

    if (dto.slug !== undefined && dto.slug !== form.slug) {
      const tenantId = form.tenantId;
      const duplicate = [...this.store.forms.values()].some(
        (f) =>
          f.id !== form.id &&
          f.slug === dto.slug &&
          f.tenantId === tenantId &&
          f.ownership === form.ownership,
      );
      if (duplicate) throw new BadRequestException('Form slug already exists');
      form.slug = dto.slug;
    }

    if (dto.status !== undefined) {
      if (dto.status === 'active') {
        form.status = form.activeVersionId ? 'active' : 'draft';
      } else {
        form.status = dto.status;
      }
    }

    if (dto.name !== undefined) {
      this.setFormDisplayName(formId, dto.name);
    }

    form.updatedAt = new Date();
    this.store.upsertForm(form);

    this.audit.record({
      actorId: ctx.userId,
      tenantId: ctx.tenantId,
      action: 'custom_form.update',
      resourceType: 'custom_form',
      resourceId: formId,
    });

    return this.toListRow(form);
  }

  private toListRow(form: MemoryForm) {
    return {
      id: form.id,
      slug: form.slug,
      name: this.resolveFormDisplayName(form),
      status: form.status,
      ownership: form.ownership,
      activeVersionId: form.activeVersionId,
    };
  }

  private resolveFormDisplayName(form: MemoryForm): string {
    const draft = this.store.getDraftVersion(form.id);
    const draftName = draft?.settings?.name;
    if (typeof draftName === 'string' && draftName.trim()) return draftName;
    if (form.activeVersionId) {
      const published = this.store.getVersion(form.activeVersionId);
      const pubName = published?.settings?.name;
      if (typeof pubName === 'string' && pubName.trim()) return pubName;
    }
    return form.slug;
  }

  private setFormDisplayName(formId: string, name: string) {
    const draft = this.store.getDraftVersion(formId);
    if (draft) {
      draft.settings = { ...draft.settings, name };
      draft.updatedAt = new Date();
      this.store.upsertVersion(draft);
      return;
    }
    const form = this.store.getForm(formId);
    if (form?.activeVersionId) {
      const version = this.store.getVersion(form.activeVersionId);
      if (version) {
        version.settings = { ...version.settings, name };
        version.updatedAt = new Date();
        this.store.upsertVersion(version);
      }
    }
  }

  async create(ctx: RequestContext, dto: CreateFormDto) {
    if (dto.ownership === 'system' && !canManageSystemFields(ctx)) throw new ForbiddenException();
    if (dto.ownership === 'tenant' && !canManageTenantFields(ctx)) throw new ForbiddenException();
    const tenantId = dto.ownership === 'tenant' ? ctx.tenantId : null;

    const duplicate = [...this.store.forms.values()].some(
      (f) => f.slug === dto.slug && f.tenantId === tenantId && f.ownership === dto.ownership,
    );
    if (duplicate) throw new BadRequestException('Form slug already exists');

    const now = new Date();
    const formId = this.store.newId();
    const versionId = this.store.newId();
    const sectionId = this.store.newId();

    const form: MemoryForm = {
      id: formId,
      tenantId,
      ownership: dto.ownership,
      slug: dto.slug,
      status: 'draft',
      activeVersionId: null,
      createdAt: now,
      updatedAt: now,
    };
    this.store.upsertForm(form);

    const version: MemoryVersion = {
      id: versionId,
      formId,
      versionNumber: 1,
      status: 'draft',
      settings: {
        name: dto.name,
        description: dto.description,
        submitButtonLabel: 'Submit',
        allowSaveDraft: true,
      },
      publishedAt: null,
      publishedBy: null,
      sections: [
        { id: sectionId, title: 'Section 1', description: null, sortOrder: 0, layout: { columns: 1 } },
      ],
      placements: [],
      createdAt: now,
      updatedAt: now,
    };
    this.store.upsertVersion(version);

    this.audit.record({
      actorId: ctx.userId,
      tenantId: ctx.tenantId,
      action: 'custom_form.create',
      resourceType: 'custom_form',
      resourceId: formId,
    });

    return { form, draftVersionId: versionId };
  }

  async getDraftVersion(ctx: RequestContext, formId: string) {
    await this.assertFormAccess(ctx, formId);
    const draft = this.store.getDraftVersion(formId);
    if (!draft) throw new NotFoundException('No draft version');
    return this.schema.loadVersionSchema(draft.id);
  }

  async saveDraft(ctx: RequestContext, formId: string, dto: SaveDraftVersionDto) {
    await this.assertFormAccess(ctx, formId);
    let draft = this.store.getDraftVersion(formId);
    if (!draft) {
      const latest = [...this.store.versions.values()]
        .filter((v) => v.formId === formId)
        .sort((a, b) => b.versionNumber - a.versionNumber)[0];
      const next = (latest?.versionNumber ?? 0) + 1;
      const now = new Date();
      draft = {
        id: this.store.newId(),
        formId,
        versionNumber: next,
        status: 'draft',
        settings: dto.settings,
        publishedAt: null,
        publishedBy: null,
        sections: [],
        placements: [],
        createdAt: now,
        updatedAt: now,
      };
      this.store.upsertVersion(draft);
    } else if (draft.status !== 'draft') {
      throw new BadRequestException('Cannot modify non-draft version');
    }

    if (dto.expectedVersionNumber && draft.versionNumber !== dto.expectedVersionNumber) {
      throw new BadRequestException('Stale draft version');
    }

    const sectionMap = new Map<string, string>();
    const sections = dto.sections.map((s) => {
      const id = s.id ?? this.store.newId();
      sectionMap.set(s.id ?? id, id);
      return {
        id,
        title: s.title,
        description: s.description ?? null,
        sortOrder: s.sortOrder,
        layout: { columns: s.columns },
      };
    });

    const placements: MemoryVersion['placements'] = [];
    const placementSchemas: FieldPlacementSchema[] = [];

    for (const p of dto.fields) {
      const sectionId = p.sectionId ? sectionMap.get(p.sectionId) : sections[0]?.id;
      if (!sectionId) throw new BadRequestException('Section required');
      const customField = this.store.getField(p.fieldId);
      if (!customField) throw new BadRequestException(`Unknown field ${p.fieldId}`);

      const placementId = p.id ?? this.store.newId();
      placementSchemas.push({
        id: placementId,
        sectionId,
        fieldId: p.fieldId,
        fieldKey: customField.fieldKey,
        fieldType: customField.fieldType,
        sortOrder: p.sortOrder,
        columnIndex: p.columnIndex,
        columnSpan: p.columnSpan,
      });
      placements.push({
        id: placementId,
        sectionId,
        fieldId: p.fieldId,
        sortOrder: p.sortOrder,
        columnIndex: p.columnIndex,
        columnSpan: p.columnSpan,
        placementConfig: p.placementConfig ?? {},
        formula: undefined,
      });
    }

    const formulaKeys = new Set(buildFormulaAllowedKeys(placementSchemas));

    for (let i = 0; i < dto.fields.length; i++) {
      const p = dto.fields[i];
      const customField = this.store.getField(p.fieldId);
      if (!customField) continue;
      const placement = placements[i];
      if (p.formulaExpression || isCalculatedFieldType(customField.fieldType)) {
        const expr = p.formulaExpression ?? '';
        const validation = await this.formulas.validateExpression(expr, formulaKeys);
        placement.formula = {
          expression: expr,
          parsedAst: validation.ast as unknown as Record<string, unknown>,
          dependencies: validation.dependencies,
          precision: p.formulaPrecision ?? null,
          outputType: 'number',
        };
      }
    }

    draft.settings = dto.settings;
    draft.sections = sections;
    draft.placements = placements;
    draft.updatedAt = new Date();
    this.store.upsertVersion(draft);

    return this.schema.loadVersionSchema(draft.id);
  }

  async publish(ctx: RequestContext, formId: string) {
    const form = await this.assertFormAccess(ctx, formId);
    const draft = this.store.getDraftVersion(formId);
    if (!draft) throw new NotFoundException('Draft not found');

    const schema = await this.schema.loadVersionSchema(draft.id);
    await this.formulas.validateFormFormulaGraph(schema);

    draft.status = 'published';
    draft.publishedAt = new Date();
    draft.publishedBy = ctx.userId;
    draft.updatedAt = new Date();
    this.store.upsertVersion(draft);

    form.status = 'active';
    form.activeVersionId = draft.id;
    form.updatedAt = new Date();
    this.store.upsertForm(form);

    this.audit.record({
      actorId: ctx.userId,
      tenantId: ctx.tenantId,
      action: 'custom_form.publish',
      resourceType: 'custom_form_version',
      resourceId: draft.id,
    });

    return this.schema.loadVersionSchema(draft.id);
  }

  async createDraftFromPublished(ctx: RequestContext, formId: string) {
    await this.assertFormAccess(ctx, formId);
    const published = this.store.getLatestPublished(formId);
    if (!published) throw new NotFoundException('No published version');

    const existingDraft = this.store.getDraftVersion(formId);
    if (existingDraft) return this.schema.loadVersionSchema(existingDraft.id);

    const schema = await this.schema.loadVersionSchema(published.id);
    const now = new Date();
    const draftId = this.store.newId();
    const draft: MemoryVersion = {
      id: draftId,
      formId,
      versionNumber: published.versionNumber + 1,
      status: 'draft',
      settings: { ...(schema.settings as unknown as Record<string, unknown>) },
      publishedAt: null,
      publishedBy: null,
      sections: [],
      placements: [],
      createdAt: now,
      updatedAt: now,
    };
    this.store.upsertVersion(draft);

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

  private async assertFormAccess(ctx: RequestContext, formId: string): Promise<MemoryForm> {
    const form = this.store.getForm(formId);
    if (!form) throw new NotFoundException('Form not found');
    if (form.ownership === 'system') return form;
    if (form.tenantId !== ctx.tenantId) throw new ForbiddenException();
    if (form.ownership === 'tenant' && !canManageTenantFields(ctx)) throw new ForbiddenException();
    return form;
  }
}