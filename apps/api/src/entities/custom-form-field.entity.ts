import { Column, Entity, JoinColumn, ManyToOne, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { CustomFormVersionEntity } from './custom-form-version.entity';
import { CustomFieldEntity } from './custom-field.entity';
import { CustomFormulaEntity } from './custom-formula.entity';

@Entity('custom_form_fields')
export class CustomFormFieldEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'version_id' })
  versionId!: string;

  @ManyToOne(() => CustomFormVersionEntity, (v) => v.fields, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'version_id' })
  version!: CustomFormVersionEntity;

  @Column({ type: 'uuid', name: 'section_id' })
  sectionId!: string;

  @Column({ type: 'uuid', name: 'field_id' })
  fieldId!: string;

  @ManyToOne(() => CustomFieldEntity)
  @JoinColumn({ name: 'field_id' })
  field!: CustomFieldEntity;

  @Column({ type: 'int', name: 'sort_order', default: 0 })
  sortOrder!: number;

  @Column({ type: 'int', name: 'column_index', default: 0 })
  columnIndex!: number;

  @Column({ type: 'int', name: 'column_span', default: 1 })
  columnSpan!: number;

  @Column({ type: 'jsonb', name: 'placement_config', default: {} })
  placementConfig!: Record<string, unknown>;

  @OneToOne(() => CustomFormulaEntity, (f) => f.formField, { cascade: true })
  formula?: CustomFormulaEntity;
}