import { FieldOwnership } from '@wurqi/shared';

export type WurqiRole =
  | 'system_admin'
  | 'super_admin'
  | 'tenant_admin'
  | 'form_designer'
  | 'respondent';

export interface RequestContext {
  userId: string;
  tenantId: string | null;
  roles: WurqiRole[];
}

export const REQUEST_CONTEXT = 'REQUEST_CONTEXT';

export function canManageSystemFields(ctx: RequestContext): boolean {
  return ctx.roles.includes('system_admin') || ctx.roles.includes('super_admin');
}

export function canManageTenantFields(ctx: RequestContext): boolean {
  return (
    canManageSystemFields(ctx) ||
    ctx.roles.includes('tenant_admin') ||
    ctx.roles.includes('form_designer')
  );
}

export function assertTenantScope(ctx: RequestContext, tenantId: string | null): void {
  if (tenantId === null) return;
  if (!ctx.tenantId || ctx.tenantId !== tenantId) {
    throw new Error('TENANT_MISMATCH');
  }
}

export function resolveFieldAccess(
  ctx: RequestContext,
  ownership: FieldOwnership,
  fieldTenantId: string | null,
): { read: boolean; write: boolean } {
  if (ownership === 'system') {
    return { read: true, write: canManageSystemFields(ctx) };
  }
  if (!fieldTenantId || fieldTenantId !== ctx.tenantId) {
    return { read: false, write: false };
  }
  return { read: true, write: canManageTenantFields(ctx) };
}