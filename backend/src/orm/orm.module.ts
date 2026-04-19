import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MetadataEntity } from '../entities/metadata-entity.entity';
import { MetadataField } from '../entities/metadata-field.entity';
import { MetadataRelationship } from '../entities/metadata-relationship.entity';
import { DynamicEntity } from '../entities/dynamic-entity.entity';
import { MetadataRegistryService } from './metadata-registry.service';
import { SchemaValidatorService } from './schema-validator.service';
import { DynamicOrmBuilderService } from './dynamic-orm-builder.service';
import { AdvancedOrmService } from './advanced-orm.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      MetadataEntity,
      MetadataField,
      MetadataRelationship,
      DynamicEntity,
    ]),
  ],
  providers: [
    MetadataRegistryService,
    SchemaValidatorService,
    DynamicOrmBuilderService,
    AdvancedOrmService,
  ],
  exports: [
    MetadataRegistryService,
    SchemaValidatorService,
    DynamicOrmBuilderService,
    AdvancedOrmService,
  ],
})
export class OrmModule {}
