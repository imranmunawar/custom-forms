import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CustomFieldEntity } from '../entities/custom-field.entity';
import { CustomFieldOptionEntity } from '../entities/custom-field-option.entity';
import { CustomFormFieldEntity } from '../entities/custom-form-field.entity';
import { CreateCustomFieldDto, UpdateCustomFieldDto } from './dto/create-field.dto';
import { canManageSystemFields, canManageTenantFields, RequestContext } from '../security/request-context';
import { FIELD_TYPE_REGISTRY } from '@wurqi/shared';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class CustomFieldsDbService {
  constructor(
    @InjectRepository(CustomFieldEntity)
    private readonly fields: Repository<CustomFieldEntity>,
    @InjectRepository(CustomFieldOptionEntity)
    private readonly options: Repository<CustomFieldOptionEntity>,
    @InjectRepository(CustomFormFieldEntity)
    private readonly formFields: Repository<CustomFormFieldEntity>,
    private readonly audit: AuditService,
  ) {}

  async getUsageCount(_ctx: RequestContext, id: string): Promise<{ count: number }> {
    const count = await this.formFields.count({ where: { fieldId: id } });
    return { count };
  }

  async list(ctx: RequestContext, q?: string) {
    const qb = this.fields.createQueryBuilder('f').leftJoinAndSelect('f.options', 'o');

    qb.where(
      '(f.ownership = :sys AND f.status = :active) OR f.tenant_id = :tenant',
      { sys: 'system', active: 'active', tenant: ctx.tenantId },
    );

    if (q) {
      qb.andWhere('(f.label ILIKE :q OR f.field_key ILIKE :q)', { q: `%${q}%` });
    }

    qb.orderBy('f.label', 'ASC');
    return qb.getMany();
  }

  async get(ctx: RequestContext, id: string) {
    const field = await this.fields.findOne({ where: { id }, relations: ['options'] });
    if (!field) throw new NotFoundException('Field not found');
    this.assertRead(ctx, field);
    return field;
  }

  async create(ctx: RequestContext, dto: CreateCustomFieldDto) {
    if (dto.ownership === 'system' && !canManageSystemFields(ctx)) {
      throw new ForbiddenException('Cannot create system fields');
    }
    if (dto.ownership === 'tenant' && !canManageTenantFields(ctx)) {
      throw new ForbiddenException('Cannot create tenant fields');
    }
  const tenantId = dto.ownership === 'tenant' ? ctx.tenantId : null;
  if (dto.ownership === 'tenant' && !tenantId) throw new BadRequestException('Tenant required');

    const def = FIELD_TYPE_REGISTRY[dto.fieldType];
    if (def.supportsOptions && (!dto.options || dto.options.length === 0)) {
      throw new BadRequestException('Options required for this field type');
    }

    const field = this.fields.create({
      tenantId,
      ownership: dto.ownership,
      fieldKey: dto.fieldKey,
      fieldType: dto.fieldType,
      label: dto.label,
      description: dto.description ?? null,
      helpText: dto.helpText ?? null,
      config: dto.config ?? {},
      isProtected: dto.ownership === 'system' || Boolean(dto.isProtected),
      status: 'active',
    });
    const saved = await this.fields.save(field);

    if (dto.options?.length) {
      const opts = dto.options.map((o, i) =>
        this.options.create({
          fieldId: saved.id,
          value: o.value,
          label: o.label,
          sortOrder: o.sortOrder ?? i,
        }),
      );
      await this.options.save(opts);
    }

    this.audit.record({
      actorId: ctx.userId,
      tenantId: ctx.tenantId,
      action: 'custom_field.create',
      resourceType: 'custom_field',
      resourceId: saved.id,
    });

    return this.get(ctx, saved.id);
  }

  async update(ctx: RequestContext, id: string, dto: UpdateCustomFieldDto) {
    const field = await this.get(ctx, id);
    this.assertWrite(ctx, field);

    const def = FIELD_TYPE_REGISTRY[field.fieldType];
    if (dto.options !== undefined) {
      if (!def.supportsOptions) throw new BadRequestException('Field type does not support options');
      if (dto.options.length === 0) throw new BadRequestException('Options required for this field type');
    }

    const nextStatus = dto.status ?? field.status;
    if (nextStatus === 'inactive' && nextStatus !== field.status) {
      const usage = await this.formFields.count({ where: { fieldId: id } });
      if (usage > 0) {
        throw new BadRequestException('Cannot deactivate field while it is placed on a form');
      }
    }

    Object.assign(field, {
      label: dto.label ?? field.label,
      description: dto.description ?? field.description,
      helpText: dto.helpText ?? field.helpText,
      config: dto.config ? { ...field.config, ...dto.config } : field.config,
      status: nextStatus,
    });

    await this.fields.save(field);

    if (dto.options !== undefined) {
      await this.options.delete({ fieldId: id });
      const opts = dto.options.map((o, i) =>
        this.options.create({
          fieldId: id,
          value: o.value,
          label: o.label,
          sortOrder: o.sortOrder ?? i,
        }),
      );
      await this.options.save(opts);
    }

    this.audit.record({
      actorId: ctx.userId,
      tenantId: ctx.tenantId,
      action: 'custom_field.update',
      resourceType: 'custom_field',
      resourceId: id,
    });
    return this.get(ctx, id);
  }

  private assertRead(ctx: RequestContext, field: CustomFieldEntity) {
    if (field.ownership === 'system') return;
    if (field.tenantId !== ctx.tenantId) throw new ForbiddenException();
  }

  private assertWrite(ctx: RequestContext, field: CustomFieldEntity) {
    if (field.isProtected && field.ownership === 'system' && !canManageSystemFields(ctx)) {
      throw new ForbiddenException('Protected system field');
    }
    if (field.ownership === 'tenant' && field.tenantId !== ctx.tenantId) {
      throw new ForbiddenException();
    }
    if (field.ownership === 'tenant' && !canManageTenantFields(ctx)) {
      throw new ForbiddenException();
    }
  }
}