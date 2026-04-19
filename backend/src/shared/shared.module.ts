import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MetadataService } from '../services/metadata.service';
import { DynamicEntityService } from '../services/dynamic-entity.service';
import { Tenant } from '../entities/tenant.entity';
import { User } from '../entities/user.entity';
import { MetadataEntity } from '../entities/metadata-entity.entity';
import { MetadataField } from '../entities/metadata-field.entity';
import { MetadataRelationship } from '../entities/metadata-relationship.entity';
import { DynamicEntity } from '../entities/dynamic-entity.entity';
import { OrmModule } from '../orm/orm.module';
import { EventsModule } from '../events/events.module';

/**
 * SharedModule
 * 
 * Provides core services that are needed across multiple modules:
 * - MetadataService: Manages entity metadata
 * - DynamicEntityService: Creates and manages dynamic entities
 * 
 * This module should be imported by any module that needs access to these services.
 * Centralizes TypeORM feature registration to avoid duplicate imports.
 */
@Module({
  imports: [
    // Note: TypeOrmModule.forRoot is called in AppModule, so we only use forFeature here
    TypeOrmModule.forFeature([Tenant, User, MetadataEntity, MetadataField, MetadataRelationship, DynamicEntity]),
    OrmModule,
    EventsModule,
  ],
  providers: [MetadataService, DynamicEntityService],
  exports: [MetadataService, DynamicEntityService],
})
export class SharedModule {}
