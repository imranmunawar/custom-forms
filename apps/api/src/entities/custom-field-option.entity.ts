import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { CustomFieldEntity } from './custom-field.entity';

@Entity('custom_field_options')
export class CustomFieldOptionEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'field_id' })
  fieldId!: string;

  @ManyToOne(() => CustomFieldEntity, (f) => f.options, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'field_id' })
  field!: CustomFieldEntity;

  @Column({ type: 'varchar', length: 128 })
  value!: string;

  @Column({ type: 'varchar', length: 255 })
  label!: string;

  @Column({ type: 'int', name: 'sort_order', default: 0 })
  sortOrder!: number;
}