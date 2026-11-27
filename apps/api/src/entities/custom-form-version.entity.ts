import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { FormVersionStatus } from '@wurqi/shared';
import { CustomFormEntity } from './custom-form.entity';
import { CustomFormSectionEntity } from './custom-form-section.entity';
import { CustomFormFieldEntity } from './custom-form-field.entity';

@Entity('custom_form_versions')
export class CustomFormVersionEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'form_id' })
  formId!: string;

  @ManyToOne(() => CustomFormEntity, (f) => f.versions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'form_id' })
  form!: CustomFormEntity;

  @Column({ type: 'int', name: 'version_number' })
  versionNumber!: number;

  @Column({ type: 'varchar', length: 16 })
  status!: FormVersionStatus;

  @Column({ type: 'jsonb', default: {} })
  settings!: Record<string, unknown>;

  @Column({ type: 'timestamptz', name: 'published_at', nullable: true })
  publishedAt!: Date | null;

  @Column({ type: 'uuid', name: 'published_by', nullable: true })
  publishedBy!: string | null;

  @OneToMany(() => CustomFormSectionEntity, (s) => s.version, { cascade: true })
  sections!: CustomFormSectionEntity[];

  @OneToMany(() => CustomFormFieldEntity, (f) => f.version, { cascade: true })
  fields!: CustomFormFieldEntity[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}