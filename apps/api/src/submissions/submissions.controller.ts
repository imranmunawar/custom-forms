import { Body, Controller, Get, Param, Post, Req, Optional } from '@nestjs/common';
import { IsBoolean, IsObject, IsOptional, IsUUID } from 'class-validator';
import { Request } from 'express';
import { getRequestContext } from '../security/tenant-context.guard';
import { SubmissionsDbService } from './submissions.service';
import { SubmissionsMemoryService } from './submissions-memory.service';
import { isMemoryStorage } from '../storage/storage-mode';

class CreateSubmissionDto {
  @IsUUID()
  formVersionId!: string;

  @IsObject()
  values!: Record<string, unknown>;

  @IsOptional() @IsUUID()
  workItemId?: string;

  @IsOptional() @IsBoolean()
  asDraft?: boolean;
}

type SubmissionsServicePort = SubmissionsMemoryService | SubmissionsDbService;

@Controller('submissions')
export class SubmissionsController {
  private readonly service: SubmissionsServicePort;

  constructor(
    @Optional() private readonly memory?: SubmissionsMemoryService,
    @Optional() private readonly db?: SubmissionsDbService,
  ) {
    if (isMemoryStorage()) {
      if (!memory) throw new Error('In-memory submissions service is not configured');
      this.service = memory;
    } else {
      if (!db) throw new Error('Database storage is not configured');
      this.service = db;
    }
  }

  @Post()
  create(@Req() req: Request, @Body() dto: CreateSubmissionDto) {
    return this.service.create(getRequestContext(req), dto.formVersionId, dto.values, {
      workItemId: dto.workItemId,
      asDraft: dto.asDraft,
    });
  }

  @Get(':id')
  get(@Req() req: Request, @Param('id') id: string) {
    return this.service.get(getRequestContext(req), id);
  }
}