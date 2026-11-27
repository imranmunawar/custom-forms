import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CustomFormEntity } from '../entities/custom-form.entity';
import { CustomFormVersionEntity } from '../entities/custom-form-version.entity';
import { RequestContext } from '../security/request-context';
import { FormSchemaService } from '../custom-forms/form-schema.service';
import { RuntimeFormResponse } from '@wurqi/shared';

@Injectable()
export class RuntimeDbService {
  constructor(
    @InjectRepository(CustomFormEntity) private readonly forms: Repository<CustomFormEntity>,
    @InjectRepository(CustomFormVersionEntity) private readonly versions: Repository<CustomFormVersionEntity>,
    private readonly schema: FormSchemaService,
  ) {}

  async getPublishedRuntime(ctx: RequestContext, formId: string): Promise<RuntimeFormResponse> {
    const form = await this.forms.findOne({ where: { id: formId } });
    if (!form) throw new NotFoundException();
    this.assertTenant(ctx, form.tenantId);
    if (form.status !== 'active') throw new NotFoundException('Form is not active');
    if (!form.activeVersionId) throw new NotFoundException('No active version');

    const schema = await this.schema.loadVersionSchema(form.activeVersionId);
    return { schema, isPreview: false };
  }

  async getByVersion(ctx: RequestContext, versionId: string, isPreview: boolean): Promise<RuntimeFormResponse> {
    const version = await this.versions.findOne({ where: { id: versionId }, relations: ['form'] });
    if (!version) throw new NotFoundException();
    this.assertTenant(ctx, version.form.tenantId);
    if (!isPreview && version.status !== 'published') {
      throw new ForbiddenException('Only published versions are available at runtime');
    }

    const schema = await this.schema.loadVersionSchema(versionId);
    return { schema, isPreview };
  }

  private assertTenant(ctx: RequestContext, tenantId: string | null) {
    if (tenantId === null) return;
    if (ctx.tenantId !== tenantId) throw new ForbiddenException();
  }
}