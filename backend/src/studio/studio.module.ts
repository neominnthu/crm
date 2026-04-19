// File: backend/src/studio/studio.module.ts
// Purpose: Studio Builder Module
//
// Provides:
// - Entity Schema Designer service
// - REST API endpoints
// - Database entity management

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MetadataEntity } from '../entities/metadata-entity.entity';
import { MetadataField } from '../entities/metadata-field.entity';
import { MetadataRelationship } from '../entities/metadata-relationship.entity';
import { StudioDesignerService } from './services/studio-designer.service';
import { StudioDesignerController } from './controllers/studio-designer.controller';
import { OrmModule } from '../orm/orm.module';
import { EventsModule } from '../events/events.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([MetadataEntity, MetadataField, MetadataRelationship]),
    OrmModule,
    EventsModule,
  ],
  controllers: [StudioDesignerController],
  providers: [StudioDesignerService],
  exports: [StudioDesignerService],
})
export class StudioModule {}