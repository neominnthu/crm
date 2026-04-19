import { IsString, IsOptional, IsBoolean, IsObject, IsNumber } from 'class-validator';

export class CreateFieldDto {
  @IsString()
  name: string;

  @IsString()
  type: string;

  @IsOptional()
  @IsBoolean()
  required?: boolean;

  @IsOptional()
  defaultValue?: any;

  @IsOptional()
  @IsObject()
  validationRules?: any;

  @IsOptional()
  @IsNumber()
  displayOrder?: number;
}