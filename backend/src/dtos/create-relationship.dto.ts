import { IsString, IsOptional } from 'class-validator';

export class CreateRelationshipDto {
  @IsString()
  fromEntityId: string;

  @IsString()
  toEntityId: string;

  @IsString()
  relationshipType: string;

  @IsOptional()
  @IsString()
  foreignKeyName?: string;
}