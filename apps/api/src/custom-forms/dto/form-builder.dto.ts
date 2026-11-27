import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateFormDto {
  @IsIn(['system', 'tenant'])
  ownership!: 'system' | 'tenant';

  @IsString() @MaxLength(128)
  slug!: string;

  @IsString() @MaxLength(255)
  name!: string;

  @IsOptional() @IsString()
  description?: string;
}

export class UpdateFormDto {
  @IsOptional() @IsString() @MaxLength(255)
  name?: string;

  @IsOptional() @IsString() @MaxLength(128)
  slug?: string;

  @IsOptional() @IsIn(['draft', 'active', 'inactive', 'retired'])
  status?: 'draft' | 'active' | 'inactive' | 'retired';
}

class SectionDto {
  @IsOptional() @IsUUID()
  id?: string;

  @IsString() @MaxLength(255)
  title!: string;

  @IsOptional() @IsString()
  description?: string;

  @IsInt() @Min(0)
  sortOrder!: number;

  @IsIn([1, 2, 3])
  columns!: 1 | 2 | 3;
}

class PlacementDto {
  @IsOptional() @IsUUID()
  id?: string;

  @IsOptional() @IsUUID()
  sectionId?: string;

  @IsUUID()
  fieldId!: string;

  @IsInt() @Min(0)
  sortOrder!: number;

  @IsInt() @Min(0)
  columnIndex!: number;

  @IsInt() @Min(1)
  columnSpan!: number;

  @IsOptional() @IsObject()
  placementConfig?: Record<string, unknown>;

  @IsOptional() @IsString()
  formulaExpression?: string;

  @IsOptional() @IsInt()
  formulaPrecision?: number;
}

export class SaveDraftVersionDto {
  @IsObject()
  settings!: Record<string, unknown>;

  @IsArray() @ValidateNested({ each: true }) @Type(() => SectionDto)
  sections!: SectionDto[];

  @IsArray() @ValidateNested({ each: true }) @Type(() => PlacementDto)
  fields!: PlacementDto[];

  @IsOptional() @IsInt()
  expectedVersionNumber?: number;
}