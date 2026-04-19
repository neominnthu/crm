// File: backend/src/audit/audit.module.ts
// Purpose: Module to provide audit trail services

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditService } from './audit.service';
import { AuditController } from './audit.controller';
import { EventsModule } from '../events/events.module';
import { AuditLog } from '../entities/audit-log.entity';

/**
 * AuditModule
 * 
 * Provides:
 * - AuditService: Log and query entity changes
 * - AuditController: REST API endpoints for audit queries
 * 
 * Dependencies:
 * - EventsModule: Subscribe to entity lifecycle events
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([AuditLog]),
    EventsModule,
  ],
  controllers: [AuditController],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
