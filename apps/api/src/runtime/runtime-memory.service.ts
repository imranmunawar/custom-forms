import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { RequestContext } from '../security/request-context';
import { FormSchemaMemoryService } from '../custom-forms/form-schema-memory.service';
import { RuntimeFormResponse } from '@wurqi/shared';
import { MemoryStore } from '../storage/memory-store';

@Injectable()
export class RuntimeMemoryService {
  constructor(
    private readonly store: MemoryStore,
    private readonly schema: FormSchemaMemoryService,
  ) {}

  async getPublishedRuntime(ctx: RequestContext, formId: string): Promise<RuntimeFormResponse> {
    const form = this.store.getForm(formId);
    if (!form) throw new NotFoundException();
    this.assertTenant(ctx, form.tenantId);
    if (form.status !== 'active') throw new NotFoundException('Form is not active');
    if (!form.activeVersionId) throw new NotFoundException('No active version');

    const schema = await this.schema.loadVersionSchema(form.activeVersionId);
    return { schema, isPreview: false };
  }

  async getByVersion(ctx: RequestContext, versionId: string, isPreview: boolean): Promise<RuntimeFormResponse> {
    const version = this.store.getVersion(versionId);
    if (!version) throw new NotFoundException();
    const form = this.store.getForm(version.formId);
    if (!form) throw new NotFoundException();
    this.assertTenant(ctx, form.tenantId);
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