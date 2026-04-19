// File: backend/src/ai/ai.controller.ts
// Purpose: REST API endpoints for AI features
//
// Endpoints:
// - POST /ai/summarize - Document summarization
// - POST /ai/search-recommendations - Smart search suggestions
// - POST /ai/workflow-suggestions - Automated workflow suggestions
// - POST /ai/natural-query - Natural language to domain conversion
// - POST /ai/analyze - Entity data analysis

import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { AiService, SummarizationRequest, SearchRecommendation, WorkflowSuggestion } from './ai.service';

@Controller('ai')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('summarize')
  @Roles('admin', 'editor', 'viewer')
  async summarizeDocument(@Body() request: SummarizationRequest) {
    const summary = await this.aiService.summarizeDocument(request);
    return { summary };
  }

  @Post('search-recommendations')
  @Roles('admin', 'editor', 'viewer')
  async getSearchRecommendations(
    @Body() body: { entityType: string; tenantId: string; userHistory?: string[] },
  ): Promise<SearchRecommendation> {
    return this.aiService.getSearchRecommendations(
      body.entityType,
      body.tenantId,
      body.userHistory,
    );
  }

  @Post('workflow-suggestions')
  @Roles('admin', 'editor')
  async suggestWorkflows(
    @Body() body: { entityType: string; tenantId: string; sampleData?: any[] },
  ): Promise<WorkflowSuggestion[]> {
    return this.aiService.suggestWorkflows(
      body.entityType,
      body.tenantId,
      body.sampleData,
    );
  }

  @Post('natural-query')
  @Roles('admin', 'editor', 'viewer')
  async processNaturalLanguageQuery(
    @Body() body: { query: string; entityType: string; tenantId: string },
  ) {
    const domain = await this.aiService.processNaturalLanguageQuery(
      body.query,
      body.entityType,
      body.tenantId,
    );
    return { domain };
  }

  @Post('analyze')
  @Roles('admin', 'editor')
  async analyzeEntityData(
    @Body() body: { entityType: string; tenantId: string; data: any[] },
  ) {
    return this.aiService.analyzeEntityData(
      body.entityType,
      body.tenantId,
      body.data,
    );
  }
}