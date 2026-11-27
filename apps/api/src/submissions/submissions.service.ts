import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CustomFormSubmissionEntity } from '../entities/custom-form-submission.entity';
import { CustomFormEntity } from '../entities/custom-form.entity';
import { CustomFormVersionEntity } from '../entities/custom-form-version.entity';
import { RequestContext } from '../security/request-context';
import { FormSchemaService } from '../custom-forms/form-schema.service';
import { FormulasService } from '../formulas/formulas.service';
import { AuditService } from '../audit/audit.service';
import {
  buildPlacementRefById,
  FieldPlacementSchema,
  isCalculatedFieldType,
  isFieldRequired,
  isFieldVisible,
} from '@wurqi/shared';

@Injectable()
export class SubmissionsDbService {
  constructor(
    @InjectRepository(CustomFormSubmissionEntity)
    private readonly submissions: Repository<CustomFormSubmissionEntity>,
    @InjectRepository(CustomFormEntity) private readonly forms: Repository<CustomFormEntity>,
    @InjectRepository(CustomFormVersionEntity) private readonly versions: Repository<CustomFormVersionEntity>,
    private readonly schema: FormSchemaService,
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

    const version = await this.versions.findOne({ where: { id: formVersionId } });
    if (!version || version.status !== 'published') {
      throw new BadRequestException('Submissions require a published form version');
    }

    const form = await this.forms.findOne({ where: { id: version.formId } });
    if (!form) throw new NotFoundException();

    const schema = await this.schema.loadVersionSchema(formVersionId);
    this.validateRequired(schema.fields, values);
    const authoritativeValues = this.formulas.evaluateForSubmit(schema, values);

    const saved = await this.submissions.save(
      this.submissions.create({
        tenantId: ctx.tenantId,
        formVersionId,
        formId: version.formId,
        respondentId: ctx.userId,
        workItemId: opts.workItemId ?? null,
        status: opts.asDraft ? 'draft' : 'submitted',
        values: authoritativeValues,
      }),
    );

    this.audit.record({
      actorId: ctx.userId,
      tenantId: ctx.tenantId,
      action: opts.asDraft ? 'submission.draft' : 'submission.submit',
      resourceType: 'custom_form_submission',
      resourceId: saved.id,
    });

    return saved;
  }

  async get(ctx: RequestContext, id: string) {
    const row = await this.submissions.findOne({ where: { id } });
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