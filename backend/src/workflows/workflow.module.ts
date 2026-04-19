// File: backend/src/workflows/workflow.module.ts
// Purpose: Module for workflow automation engine

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WorkflowService } from './workflow.service';
import { WorkflowController } from './workflow.controller';
import { EventsModule } from '../events/events.module';
import { SharedModule } from '../shared/shared.module';
import { Workflow } from '../entities/workflow.entity';
import { WorkflowExecution } from '../entities/workflow-execution.entity';

/**
 * WorkflowModule
 * 
 * Provides:
 * - WorkflowService: Create, update, execute workflows
 * - Workflow job processing queue
 * - Execution history and debugging
 * - WorkflowController: REST API endpoints
 * 
 * Dependencies:
 * - EventsModule: Listen for entity lifecycle events
 * - SharedModule: Access to DynamicEntityService
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([Workflow, WorkflowExecution]),
    EventsModule,
    SharedModule,
  ],
  controllers: [WorkflowController],
  providers: [WorkflowService],
  exports: [WorkflowService],
})
export class WorkflowModule {}
