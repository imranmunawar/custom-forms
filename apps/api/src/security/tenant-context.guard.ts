import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { REQUEST_CONTEXT, RequestContext, WurqiRole } from './request-context';

/**
 * Resolves trusted tenant/user context from headers until Wurqi IAM is wired.
 * Never trust tenant IDs from request bodies.
 */
@Injectable()
export class TenantContextGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<Request & { wurqi?: RequestContext }>();
    const userId = req.header('x-user-id');
    const tenantId = req.header('x-tenant-id') ?? null;
    const rolesHeader = req.header('x-user-roles') ?? 'tenant_admin';

    if (!userId) {
      if (process.env.ALLOW_DEV_AUTH !== 'false') {
        req.wurqi = {
          userId: '00000000-0000-4000-8000-000000000001',
          tenantId: tenantId ?? '00000000-0000-4000-8000-000000000010',
          roles: ['tenant_admin', 'form_designer'] as WurqiRole[],
        };
        return true;
      }
      throw new UnauthorizedException('Authentication required');
    }

    const roles = rolesHeader.split(',').map((r) => r.trim()) as WurqiRole[];
    if (roles.some((r) => r === 'system_admin' || r === 'super_admin')) {
      req.wurqi = { userId, tenantId, roles };
      return true;
    }
    if (!tenantId) {
      throw new ForbiddenException('Tenant context required');
    }

    req.wurqi = { userId, tenantId, roles };
    return true;
  }
}

export function getRequestContext(req: Request & { wurqi?: RequestContext }): RequestContext {
  if (!req.wurqi) throw new UnauthorizedException();
  return req.wurqi;
}