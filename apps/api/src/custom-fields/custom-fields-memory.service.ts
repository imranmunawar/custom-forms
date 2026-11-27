import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateCustomFieldDto, UpdateCustomFieldDto } from './dto/create-field.dto';
import { canManageSystemFields, canManageTenantFields, RequestContext } from '../security/request-context';
import { FIELD_TYPE_REGISTRY } from '@wurqi/shared';
import { AuditService } from '../audit/audit.service';
import { MemoryStore } from '../storage/memory-store';

@Injectable()
export class CustomFieldsMemoryService {
  constructor(
    private readonly store: MemoryStore,
    private readonly audit: AuditService,
  ) {}

  async list(ctx: RequestContext, q?: string) {
    return this.store.listFieldsForTenant(ctx.tenantId, q);
  }

  async get(ctx: RequestContext, id: string) {
    const field = this.store.getField(id);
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

    const scopeKey = `${dto.ownership}:${tenantId ?? 'global'}:${dto.fieldKey}`;
    const duplicate = [...this.store.fields.values()].some(
      (f) => `${f.ownership}:${f.tenantId ?? 'global'}:${f.fieldKey}` === scopeKey,
    );
    if (duplicate) throw new BadRequestException('Field key already exists in this scope');

    const def = FIELD_TYPE_REGISTRY[dto.fieldType];
    if (def.supportsOptions && (!dto.options || dto.options.length === 0)) {
      throw new BadRequestException('Options required for this field type');
    }

    const now = new Date();
    const id = this.store.newId();
    this.store.upsertField({
      id,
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
      options:
        dto.options?.map((o, i) => ({
          id: this.store.newId(),
          value: o.value,
          label: o.label,
          sortOrder: o.sortOrder ?? i,
        })) ?? [],
      createdAt: now,
      updatedAt: now,
    });

    this.audit.record({
      actorId: ctx.userId,
      tenantId: ctx.tenantId,
      action: 'custom_field.create',
      resourceType: 'custom_field',
      resourceId: id,
    });

    return this.get(ctx, id);
  }

  async getUsageCount(_ctx: RequestContext, id: string): Promise<{ count: number }> {
    const field = this.store.getField(id);
    if (!field) throw new NotFoundException('Field not found');
    return { count: this.store.countFieldUsages(id) };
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
      const usage = this.store.countFieldUsages(id);
      if (usage > 0) {
        throw new BadRequestException('Cannot deactivate field while it is placed on a form');
      }
    }

    const nextOptions =
      dto.options === undefined
        ? field.options
        : dto.options.map((o, i) => ({
            id: field.options[i]?.id ?? this.store.newId(),
            value: o.value,
            label: o.label,
            sortOrder: o.sortOrder ?? i,
          }));

    this.store.upsertField({
      ...field,
      label: dto.label ?? field.label,
      description: dto.description ?? field.description,
      helpText: dto.helpText ?? field.helpText,
      config: dto.config ? { ...field.config, ...dto.config } : field.config,
      status: nextStatus,
      options: nextOptions,
      updatedAt: new Date(),
    });

    this.audit.record({
      actorId: ctx.userId,
      tenantId: ctx.tenantId,
      action: 'custom_field.update',
      resourceType: 'custom_field',
      resourceId: id,
    });
    return this.get(ctx, id);
  }

  private assertRead(ctx: RequestContext, field: { ownership: string; tenantId: string | null }) {
    if (field.ownership === 'system') return;
    if (field.tenantId !== ctx.tenantId) throw new ForbiddenException();
  }

  private assertWrite(
    ctx: RequestContext,
    field: { ownership: string; tenantId: string | null; isProtected: boolean },
  ) {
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