import { Body, Controller, Get, Param, Patch, Post, Req, Optional } from '@nestjs/common';
import { Request } from 'express';
import { CreateFormDto, SaveDraftVersionDto, UpdateFormDto } from './dto/form-builder.dto';
import { getRequestContext } from '../security/tenant-context.guard';
import { CustomFormsDbService } from './custom-forms.service';
import { CustomFormsMemoryService } from './custom-forms-memory.service';
import { isMemoryStorage } from '../storage/storage-mode';

type FormsService = CustomFormsMemoryService | CustomFormsDbService;

@Controller('custom-forms')
export class CustomFormsController {
  private readonly service: FormsService;

  constructor(
    @Optional() private readonly memory?: CustomFormsMemoryService,
    @Optional() private readonly db?: CustomFormsDbService,
  ) {
    if (isMemoryStorage()) {
      if (!memory) throw new Error('In-memory custom forms service is not configured');
      this.service = memory;
    } else {
      if (!db) throw new Error('Database storage is not configured');
      this.service = db;
    }
  }

  @Get()
  list(@Req() req: Request) {
    return this.service.list(getRequestContext(req));
  }

  @Post()
  create(@Req() req: Request, @Body() dto: CreateFormDto) {
    return this.service.create(getRequestContext(req), dto);
  }

  @Get(':formId')
  getOne(@Req() req: Request, @Param('formId') formId: string) {
    return this.service.get(getRequestContext(req), formId);
  }

  @Patch(':formId')
  update(@Req() req: Request, @Param('formId') formId: string, @Body() dto: UpdateFormDto) {
    return this.service.update(getRequestContext(req), formId, dto);
  }

  @Get(':formId/draft')
  getDraft(@Req() req: Request, @Param('formId') formId: string) {
    return this.service.getDraftVersion(getRequestContext(req), formId);
  }

  @Post(':formId/draft')
  saveDraft(@Req() req: Request, @Param('formId') formId: string, @Body() dto: SaveDraftVersionDto) {
    return this.service.saveDraft(getRequestContext(req), formId, dto);
  }

  @Post(':formId/publish')
  publish(@Req() req: Request, @Param('formId') formId: string) {
    return this.service.publish(getRequestContext(req), formId);
  }

  @Post(':formId/draft-from-published')
  draftFromPublished(@Req() req: Request, @Param('formId') formId: string) {
    return this.service.createDraftFromPublished(getRequestContext(req), formId);
  }
}