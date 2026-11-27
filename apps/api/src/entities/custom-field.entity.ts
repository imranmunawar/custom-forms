import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { FieldOwnership, FieldStatus, FieldType } from '@wurqi/shared';
import { CustomFieldOptionEntity } from './custom-field-option.entity';

@Entity('custom_fields')
@Index(['ownership', 'tenantId', 'fieldKey'], { unique: true })
export class CustomFieldEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'tenant_id', nullable: true })
  tenantId!: string | null;

  @Column({ type: 'varchar', length: 16 })
  ownership!: FieldOwnership;

  @Column({ type: 'varchar', name: 'field_key', length: 128 })
  fieldKey!: string;

  @Column({ type: 'varchar', length: 64 })
  fieldType!: FieldType;

  @Column({ type: 'varchar', length: 255 })
  label!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'text', name: 'help_text', nullable: true })
  helpText!: string | null;

  @Column({ type: 'jsonb', default: {} })
  config!: Record<string, unknown>;

  @Column({ type: 'varchar', length: 16, default: 'active' })
  status!: FieldStatus;

  @Column({ type: 'boolean', name: 'is_protected', default: false })
  isProtected!: boolean;

  @OneToMany(() => CustomFieldOptionEntity, (o) => o.field, { cascade: true })
  options!: CustomFieldOptionEntity[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
}