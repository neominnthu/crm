import { IsString, IsOptional } from 'class-validator';

export class CreateEntityDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;
}