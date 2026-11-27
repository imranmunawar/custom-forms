import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomFormSubmissionEntity } from '../entities/custom-form-submission.entity';
import { CustomFormEntity } from '../entities/custom-form.entity';
import { CustomFormVersionEntity } from '../entities/custom-form-version.entity';
import { SubmissionsController } from './submissions.controller';
import { SubmissionsDbService } from './submissions.service';
import { SubmissionsMemoryService } from './submissions-memory.service';
import { CustomFormsModule } from '../custom-forms/custom-forms.module';
import { FormulasModule } from '../formulas/formulas.module';
import { isMemoryStorage } from '../storage/storage-mode';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: isMemoryStorage()
    ? [CustomFormsModule, FormulasModule, AuditModule]
    : [
        TypeOrmModule.forFeature([CustomFormSubmissionEntity, CustomFormEntity, CustomFormVersionEntity]),
        CustomFormsModule,
        FormulasModule,
        AuditModule,
      ],
  controllers: [SubmissionsController],
  providers: isMemoryStorage() ? [SubmissionsMemoryService] : [SubmissionsDbService],
})
export class SubmissionsModule {}