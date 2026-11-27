import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { CustomFormVersionEntity } from './custom-form-version.entity';

@Entity('custom_form_sections')
export class CustomFormSectionEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'version_id' })
  versionId!: string;

  @ManyToOne(() => CustomFormVersionEntity, (v) => v.sections, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'version_id' })
  version!: CustomFormVersionEntity;

  @Column({ type: 'varchar', length: 255 })
  title!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'int', name: 'sort_order', default: 0 })
  sortOrder!: number;

  @Column({ type: 'jsonb', default: { columns: 1 } })
  layout!: { columns: 1 | 2 | 3 };
}