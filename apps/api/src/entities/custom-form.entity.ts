import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { FieldOwnership } from '@wurqi/shared';
import { CustomFormVersionEntity } from './custom-form-version.entity';

export type FormLifecycleStatus = 'draft' | 'active' | 'inactive' | 'retired';

@Entity('custom_forms')
@Index(['tenantId', 'slug'], { unique: true })
export class CustomFormEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'tenant_id', nullable: true })
  tenantId!: string | null;

  @Column({ type: 'varchar', length: 16 })
  ownership!: FieldOwnership;

  @Column({ type: 'varchar', length: 128 })
  slug!: string;

  @Column({ type: 'varchar', length: 16, default: 'draft' })
  status!: FormLifecycleStatus;

  @Column({ type: 'uuid', name: 'active_version_id', nullable: true })
  activeVersionId!: string | null;

  @OneToMany(() => CustomFormVersionEntity, (v) => v.form)
  versions!: CustomFormVersionEntity[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}