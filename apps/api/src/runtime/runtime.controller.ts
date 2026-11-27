import { Controller, Get, Param, Query, Req, Optional } from '@nestjs/common';
import { Request } from 'express';
import { getRequestContext } from '../security/tenant-context.guard';
import { RuntimeDbService } from './runtime.service';
import { RuntimeMemoryService } from './runtime-memory.service';
import { isMemoryStorage } from '../storage/storage-mode';

type RuntimeServicePort = RuntimeMemoryService | RuntimeDbService;

@Controller('runtime')
export class RuntimeController {
  private readonly service: RuntimeServicePort;

  constructor(
    @Optional() private readonly memory?: RuntimeMemoryService,
    @Optional() private readonly db?: RuntimeDbService,
  ) {
    if (isMemoryStorage()) {
      if (!memory) throw new Error('In-memory runtime service is not configured');
      this.service = memory;
    } else {
      if (!db) throw new Error('Database storage is not configured');
      this.service = db;
    }
  }

  @Get('forms/:formId')
  resolvePublished(@Req() req: Request, @Param('formId') formId: string) {
    return this.service.getPublishedRuntime(getRequestContext(req), formId);
  }

  @Get('versions/:versionId')
  resolveVersion(
    @Req() req: Request,
    @Param('versionId') versionId: string,
    @Query('preview') preview?: string,
  ) {
    return this.service.getByVersion(getRequestContext(req), versionId, preview === 'true');
  }
}