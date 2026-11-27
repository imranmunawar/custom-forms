import { Injectable, Logger } from '@nestjs/common';

export interface AuditEvent {
  actorId: string;
  tenantId: string | null;
  action: string;
  resourceType: string;
  resourceId: string;
  metadata?: Record<string, unknown>;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger('AuditService');

  record(event: AuditEvent): void {
    this.logger.log(JSON.stringify({ ...event, at: new Date().toISOString() }));
  }
}