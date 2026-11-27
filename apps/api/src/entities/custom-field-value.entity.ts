import { Column, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('custom_field_values')
@Index(['tenantId', 'fieldKey'])
export class CustomFieldValueEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'submission_id' })
  submissionId!: string;

  @Column({ type: 'uuid', name: 'tenant_id' })
  tenantId!: string;

  @Column({ type: 'varchar', name: 'field_key', length: 128 })
  fieldKey!: string;

  @Column({ type: 'varchar', name: 'value_type', length: 32 })
  valueType!: string;

  @Column({ type: 'text', name: 'value_text', nullable: true })
  valueText!: string | null;

  @Column({ type: 'numeric', name: 'value_number', nullable: true })
  valueNumber!: string | null;

  @Column({ type: 'boolean', name: 'value_boolean', nullable: true })
  valueBoolean!: boolean | null;

  @Column({ type: 'timestamptz', name: 'value_timestamp', nullable: true })
  valueTimestamp!: Date | null;
}