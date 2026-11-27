import { FieldOwnership, FIELD_TYPE_CATALOGUE, FieldType } from '@wurqi/shared';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';

class FieldOptionDto {
  @IsString() @MaxLength(128) value!: string;
  @IsString() @MaxLength(255) label!: string;
  @IsOptional() sortOrder?: number;
}

export class CreateCustomFieldDto {
  @IsIn(['system', 'tenant'])
  ownership!: FieldOwnership;

  @IsString() @MaxLength(128)
  fieldKey!: string;

  @IsIn(FIELD_TYPE_CATALOGUE)
  fieldType!: FieldType;

  @IsString() @MaxLength(255)
  label!: string;

  @IsOptional() @IsString()
  description?: string;

  @IsOptional() @IsString()
  helpText?: string;

  @IsOptional() @IsObject()
  config?: Record<string, unknown>;

  @IsOptional() @IsBoolean()
  isProtected?: boolean;

  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => FieldOptionDto)
  options?: FieldOptionDto[];
}

export class UpdateCustomFieldDto {
  @IsOptional() @IsString() @MaxLength(255)
  label?: string;

  @IsOptional() @IsString()
  description?: string;

  @IsOptional() @IsString()
  helpText?: string;

  @IsOptional() @IsObject()
  config?: Record<string, unknown>;

  @IsOptional() @IsIn(['active', 'inactive', 'retired'])
  status?: 'active' | 'inactive' | 'retired';

  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => FieldOptionDto)
  options?: FieldOptionDto[];
}