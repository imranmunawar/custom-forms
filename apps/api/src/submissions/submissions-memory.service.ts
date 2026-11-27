import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { RequestContext } from '../security/request-context';
import { FormSchemaMemoryService } from '../custom-forms/form-schema-memory.service';
import { FormulasService } from '../formulas/formulas.service';
import { AuditService } from '../audit/audit.service';
import {
  buildPlacementRefById,
  FieldPlacementSchema,
  isCalculatedFieldType,
  isFieldRequired,
  isFieldVisible,
} from '@wurqi/shared';
import { MemoryStore } from '../storage/memory-store';

@Injectable()
export class SubmissionsMemoryService {
  constructor(
    private readonly store: MemoryStore,
    private readonly schema: FormSchemaMemoryService,
    private readonly formulas: FormulasService,
    private readonly audit: AuditService,
  ) {}

  async create(
    ctx: RequestContext,
    formVersionId: string,
    values: Record<string, unknown>,
    opts: { workItemId?: string; asDraft?: boolean },
  ) {
    if (!ctx.tenantId) throw new ForbiddenException();

    const version = this.store.getVersion(formVersionId);
    if (!version || version.status !== 'published') {
      throw new BadRequestException('Submissions require a published form version');
    }

    const form = this.store.getForm(version.formId);
    if (!form) throw new NotFoundException();

    const schema = await this.schema.loadVersionSchema(formVersionId);
    this.validateRequired(schema.fields, values);
    const authoritativeValues = this.formulas.evaluateForSubmit(schema, values);

    const now = new Date();
    const id = this.store.newId();
    const row = {
      id,
      tenantId: ctx.tenantId,
      formVersionId,
      formId: version.formId,
      respondentId: ctx.userId,
      workItemId: opts.workItemId ?? null,
      status: opts.asDraft ? ('draft' as const) : ('submitted' as const),
      values: authoritativeValues,
      createdAt: now,
      updatedAt: now,
    };
    this.store.submissions.set(id, row);

    this.audit.record({
      actorId: ctx.userId,
      tenantId: ctx.tenantId,
      action: opts.asDraft ? 'submission.draft' : 'submission.submit',
      resourceType: 'custom_form_submission',
      resourceId: id,
    });

    return row;
  }

  async get(ctx: RequestContext, id: string) {
    const row = this.store.submissions.get(id);
    if (!row || row.tenantId !== ctx.tenantId) throw new ForbiddenException();
    return row;
  }

  private validateRequired(fields: FieldPlacementSchema[], values: Record<string, unknown>) {
    const refById = buildPlacementRefById(fields);
    for (const f of fields) {
      if (isCalculatedFieldType(f.fieldType) || !isFieldVisible(f, values)) continue;
      if (!isFieldRequired(f, values)) continue;
      const ref = refById.get(f.id) ?? f.fieldKey;
      const v = values[ref] ?? values[f.fieldKey];
      if (v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)) {
        throw new BadRequestException({ fieldKey: ref, message: 'Required field missing' });
      }
    }
  }
}