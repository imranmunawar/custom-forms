import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomFormEntity } from '../entities/custom-form.entity';
import { CustomFormVersionEntity } from '../entities/custom-form-version.entity';
import { RuntimeController } from './runtime.controller';
import { RuntimeDbService } from './runtime.service';
import { RuntimeMemoryService } from './runtime-memory.service';
import { CustomFormsModule } from '../custom-forms/custom-forms.module';
import { isMemoryStorage } from '../storage/storage-mode';

@Module({
  imports: isMemoryStorage()
    ? [CustomFormsModule]
    : [TypeOrmModule.forFeature([CustomFormEntity, CustomFormVersionEntity]), CustomFormsModule],
  controllers: [RuntimeController],
  providers: isMemoryStorage() ? [RuntimeMemoryService] : [RuntimeDbService],
})
export class RuntimeModule {}