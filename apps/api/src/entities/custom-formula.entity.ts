import { Column, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { CustomFormFieldEntity } from './custom-form-field.entity';

@Entity('custom_formulas')
export class CustomFormulaEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid', name: 'form_field_id' })
  formFieldId!: string;

  @OneToOne(() => CustomFormFieldEntity, (f) => f.formula, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'form_field_id' })
  formField!: CustomFormFieldEntity;

  @Column({ type: 'text' })
  expression!: string;

  @Column({ type: 'jsonb', name: 'parsed_ast', nullable: true })
  parsedAst!: Record<string, unknown> | null;

  @Column({ type: 'jsonb', default: [] })
  dependencies!: string[];

  @Column({ type: 'varchar', name: 'output_type', length: 32, default: 'number' })
  outputType!: string;

  @Column({ type: 'int', nullable: true })
  precision!: number | null;
}