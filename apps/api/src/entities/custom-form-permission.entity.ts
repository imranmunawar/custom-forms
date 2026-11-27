import { Column, Entity, PrimaryGeneratedColumn, Index } from 'typeorm';

@Entity('custom_form_permissions')
@Index(['formId', 'tenantId', 'principalType', 'principalId'], { unique: true })
export class CustomFormPermissionEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'form_id' })
  formId!: string;

  @Column({ type: 'uuid', name: 'tenant_id' })
  tenantId!: string;

  @Column({ type: 'varchar', name: 'principal_type', length: 32 })
  principalType!: 'user' | 'role' | 'team';

  @Column({ type: 'uuid', name: 'principal_id' })
  principalId!: string;

  @Column({ type: 'jsonb', default: {} })
  actions!: { view?: boolean; submit?: boolean; review?: boolean; export?: boolean };
}