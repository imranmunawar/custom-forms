import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { SubmissionStatus } from '@wurqi/shared';
import { CustomFormVersionEntity } from './custom-form-version.entity';

@Entity('custom_form_submissions')
@Index(['tenantId', 'formVersionId'])
export class CustomFormSubmissionEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'tenant_id' })
  tenantId!: string;

  @Column({ type: 'uuid', name: 'form_version_id' })
  formVersionId!: string;

  @ManyToOne(() => CustomFormVersionEntity)
  @JoinColumn({ name: 'form_version_id' })
  formVersion!: CustomFormVersionEntity;

  @Column({ type: 'uuid', name: 'form_id' })
  formId!: string;

  @Column({ type: 'uuid', name: 'respondent_id' })
  respondentId!: string;

  @Column({ type: 'uuid', name: 'work_item_id', nullable: true })
  workItemId!: string | null;

  @Column({ type: 'varchar', length: 16 })
  status!: SubmissionStatus;

  @Column({ type: 'jsonb', default: {} })
  values!: Record<string, unknown>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}