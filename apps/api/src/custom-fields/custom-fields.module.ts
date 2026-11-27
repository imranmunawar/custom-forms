import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomFieldEntity } from '../entities/custom-field.entity';
import { CustomFieldOptionEntity } from '../entities/custom-field-option.entity';
import { CustomFormFieldEntity } from '../entities/custom-form-field.entity';
import { CustomFieldsController } from './custom-fields.controller';
import { CustomFieldsDbService } from './custom-fields.service';
import { CustomFieldsMemoryService } from './custom-fields-memory.service';
import { isMemoryStorage } from '../storage/storage-mode';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: isMemoryStorage()
    ? [AuditModule]
    : [TypeOrmModule.forFeature([CustomFieldEntity, CustomFieldOptionEntity, CustomFormFieldEntity]), AuditModule],
  controllers: [CustomFieldsController],
  providers: [
  ...(isMemoryStorage() ? [CustomFieldsMemoryService] : [CustomFieldsDbService]),
  ],
  exports: isMemoryStorage() ? [CustomFieldsMemoryService] : [CustomFieldsDbService],
})
export class CustomFieldsModule {}