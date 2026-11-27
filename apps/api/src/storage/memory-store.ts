import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { FieldOwnership, FieldStatus, FieldType, FormVersionStatus, SubmissionStatus } from '@wurqi/shared';
import { seedSystemData } from './seed-system-data';

export interface MemoryFieldOption {
  id: string;
  value: string;
  label: string;
  sortOrder: number;
}

export interface MemoryField {
  id: string;
  tenantId: string | null;
  ownership: FieldOwnership;
  fieldKey: string;
  fieldType: FieldType;
  label: string;
  description: string | null;
  helpText: string | null;
  config: Record<string, unknown>;
  status: FieldStatus;
  isProtected: boolean;
  options: MemoryFieldOption[];
  createdAt: Date;
  updatedAt: Date;
}

export interface MemoryFormula {
  expression: string;
  parsedAst: Record<string, unknown> | null;
  dependencies: string[];
  outputType: string;
  precision: number | null;
}

export interface MemoryPlacement {
  id: string;
  sectionId: string;
  fieldId: string;
  sortOrder: number;
  columnIndex: number;
  columnSpan: number;
  placementConfig: Record<string, unknown>;
  formula?: MemoryFormula;
}

export interface MemorySection {
  id: string;
  title: string;
  description?: string | null;
  sortOrder: number;
  layout: { columns: 1 | 2 | 3 };
}

export interface MemoryVersion {
  id: string;
  formId: string;
  versionNumber: number;
  status: FormVersionStatus;
  settings: Record<string, unknown>;
  publishedAt: Date | null;
  publishedBy: string | null;
  sections: MemorySection[];
  placements: MemoryPlacement[];
  createdAt: Date;
  updatedAt: Date;
}

export interface MemoryForm {
  id: string;
  tenantId: string | null;
  ownership: FieldOwnership;
  slug: string;
  status: string;
  activeVersionId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MemorySubmission {
  id: string;
  tenantId: string;
  formVersionId: string;
  formId: string;
  respondentId: string;
  workItemId: string | null;
  status: SubmissionStatus;
  values: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class MemoryStore {
  readonly fields = new Map<string, MemoryField>();
  readonly forms = new Map<string, MemoryForm>();
  readonly versions = new Map<string, MemoryVersion>();
  readonly submissions = new Map<string, MemorySubmission>();

  constructor() {
    seedSystemData(this);
  }

  newId(): string {
    return randomUUID();
  }

  upsertField(field: MemoryField): void {
    this.fields.set(field.id, field);
  }

  upsertForm(form: MemoryForm): void {
    this.forms.set(form.id, form);
  }

  upsertVersion(version: MemoryVersion): void {
    this.versions.set(version.id, version);
  }

  listFieldsForTenant(tenantId: string | null, query?: string): MemoryField[] {
    const rows = [...this.fields.values()].filter(
      (f) =>
        (f.ownership === 'system' && f.status === 'active') ||
        (f.ownership === 'tenant' && f.tenantId === tenantId),
    );
    if (!query) return rows.sort((a, b) => a.label.localeCompare(b.label));
    const q = query.toLowerCase();
    return rows
      .filter((f) => f.label.toLowerCase().includes(q) || f.fieldKey.includes(q))
      .sort((a, b) => a.label.localeCompare(b.label));
  }

  listFormsForTenant(tenantId: string | null): MemoryForm[] {
    return [...this.forms.values()]
      .filter((f) => f.ownership === 'system' || f.tenantId === tenantId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  getField(id: string): MemoryField | undefined {
    return this.fields.get(id);
  }

  getForm(id: string): MemoryForm | undefined {
    return this.forms.get(id);
  }

  getVersion(id: string): MemoryVersion | undefined {
    return this.versions.get(id);
  }

  getDraftVersion(formId: string): MemoryVersion | undefined {
    return [...this.versions.values()]
      .filter((v) => v.formId === formId && v.status === 'draft')
      .sort((a, b) => b.versionNumber - a.versionNumber)[0];
  }

  getLatestPublished(formId: string): MemoryVersion | undefined {
    return [...this.versions.values()]
      .filter((v) => v.formId === formId && v.status === 'published')
      .sort((a, b) => b.versionNumber - a.versionNumber)[0];
  }

  countFieldUsages(fieldId: string): number {
    let count = 0;
    for (const version of this.versions.values()) {
      for (const placement of version.placements) {
        if (placement.fieldId === fieldId) count += 1;
      }
    }
    return count;
  }
}