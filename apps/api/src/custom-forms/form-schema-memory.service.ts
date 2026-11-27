import { Injectable } from '@nestjs/common';
import { FormVersionSchema } from '@wurqi/shared';
import { MemoryStore } from '../storage/memory-store';
import { buildFormVersionSchema } from '../storage/form-schema-builder';

@Injectable()
export class FormSchemaMemoryService {
  constructor(private readonly store: MemoryStore) {}

  async loadVersionSchema(versionId: string): Promise<FormVersionSchema> {
    return buildFormVersionSchema(this.store, versionId);
  }
}