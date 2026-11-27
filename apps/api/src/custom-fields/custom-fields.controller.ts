import { Body, Controller, Get, Param, Patch, Post, Query, Req, Optional } from '@nestjs/common';
import { Request } from 'express';
import { CreateCustomFieldDto, UpdateCustomFieldDto } from './dto/create-field.dto';
import { getRequestContext } from '../security/tenant-context.guard';
import { FIELD_TYPE_CATALOGUE, FIELD_TYPE_REGISTRY } from '@wurqi/shared';
import { CustomFieldsDbService } from './custom-fields.service';
import { CustomFieldsMemoryService } from './custom-fields-memory.service';
import { isMemoryStorage } from '../storage/storage-mode';

type FieldsService = CustomFieldsMemoryService | CustomFieldsDbService;

@Controller('custom-fields')
export class CustomFieldsController {
  private readonly service: FieldsService;

  constructor(
    @Optional() private readonly memory?: CustomFieldsMemoryService,
    @Optional() private readonly db?: CustomFieldsDbService,
  ) {
    if (isMemoryStorage()) {
      if (!memory) throw new Error('In-memory custom fields service is not configured');
      this.service = memory;
    } else {
      if (!db) throw new Error('Database storage is not configured');
      this.service = db;
    }
  }

  @Get('catalogue')
  catalogue() {
    return FIELD_TYPE_CATALOGUE.map((t) => FIELD_TYPE_REGISTRY[t]);
  }

  @Get()
  list(@Req() req: Request, @Query('q') q?: string) {
    return this.service.list(getRequestContext(req), q);
  }

  @Get(':id/usage')
  usage(@Req() req: Request, @Param('id') id: string) {
    return this.service.getUsageCount(getRequestContext(req), id);
  }

  @Get(':id')
  get(@Req() req: Request, @Param('id') id: string) {
    return this.service.get(getRequestContext(req), id);
  }

  @Post()
  create(@Req() req: Request, @Body() dto: CreateCustomFieldDto) {
    return this.service.create(getRequestContext(req), dto);
  }

  @Patch(':id')
  update(@Req() req: Request, @Param('id') id: string, @Body() dto: UpdateCustomFieldDto) {
    return this.service.update(getRequestContext(req), id, dto);
  }
}