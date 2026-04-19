// File: backend/src/ai/ai.module.ts
// Purpose: AI Integration Module
//
// Provides:
// - AI Service with OpenAI integration
// - REST API endpoints for AI features
// - Event-driven AI operations

import { Module } from '@nestjs/common';
import { AiService } from './ai.service';
import { AiController } from './ai.controller';
import { EventsModule } from '../events/events.module';
import { OrmModule } from '../orm/orm.module';

@Module({
  imports: [EventsModule, OrmModule],
  controllers: [AiController],
  providers: [AiService],
  exports: [AiService],
})
export class AiModule {}