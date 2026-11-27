import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomFormEntity } from '../entities/custom-form.entity';
import { CustomFormVersionEntity } from '../entities/custom-form-version.entity';
import { CustomFormsController } from './custom-forms.controller';
import { CustomFormsDbService } from './custom-forms.service';
import { CustomFormsMemoryService } from './custom-forms-memory.service';
import { FormSchemaService } from './form-schema.service';
import { FormSchemaMemoryService } from './form-schema-memory.service';
import { FormulasModule } from '../formulas/formulas.module';
import { isMemoryStorage } from '../storage/storage-mode';
import { AuditModule } from '../audit/audit.module';

const memoryProviders = [FormSchemaMemoryService, CustomFormsMemoryService];
const dbProviders = [FormSchemaService, CustomFormsDbService];

@Module({
  imports: isMemoryStorage()
    ? [FormulasModule, AuditModule]
    : [TypeOrmModule.forFeature([CustomFormEntity, CustomFormVersionEntity]), FormulasModule, AuditModule],
  controllers: [CustomFormsController],
  providers: isMemoryStorage() ? memoryProviders : dbProviders,
  exports: isMemoryStorage() ? memoryProviders : dbProviders,
})
export class CustomFormsModule {}