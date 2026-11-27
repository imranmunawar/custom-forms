import { Body, Controller, Post } from '@nestjs/common';
import { IsArray, IsObject, IsString } from 'class-validator';
import { FormulasService } from './formulas.service';

class ValidateFormulaDto {
  @IsString()
  expression!: string;

  @IsArray()
  allowedFieldKeys!: string[];
}

class TestFormulaDto extends ValidateFormulaDto {
  @IsObject()
  sampleValues!: Record<string, unknown>;
}

@Controller('formulas')
export class FormulasController {
  constructor(private readonly service: FormulasService) {}

  @Post('validate')
  async validate(@Body() dto: ValidateFormulaDto) {
    return this.service.validateExpression(dto.expression, new Set(dto.allowedFieldKeys));
  }

  @Post('test')
  async test(@Body() dto: TestFormulaDto) {
    const result = this.service.testExpression(dto.expression, dto.allowedFieldKeys, dto.sampleValues);
    return { result };
  }
}