// File: backend/src/ai/ai.service.ts
// Purpose: AI Integration Service for CRM
//
// Features:
// - LLM API integration (OpenAI GPT)
// - Document summarization
// - Smart search recommendations
// - Automated workflow suggestions
// - Natural language query processing

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import { EventBusService, LifecycleEvent } from '../events/event-bus.service';
import { AdvancedOrmService } from '../orm/advanced-orm.service';

export interface SummarizationRequest {
  content: string;
  entityType: string;
  entityId: string;
  tenantId: string;
}

export interface SearchRecommendation {
  query: string;
  suggestions: string[];
  reasoning: string;
}

export interface WorkflowSuggestion {
  trigger: string;
  conditions: any[][];
  actions: any[];
  confidence: number;
  reasoning: string;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger('AiService');
  private openai: OpenAI;

  constructor(
    private configService: ConfigService,
    private eventBus: EventBusService,
    private orm: AdvancedOrmService,
  ) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (apiKey) {
      this.openai = new OpenAI({ apiKey });
    } else {
      this.logger.warn('OpenAI API key not configured. AI features will be disabled.');
    }
  }

  /**
   * Summarize document content using LLM
   */
  async summarizeDocument(request: SummarizationRequest): Promise<string> {
    if (!this.openai) {
      throw new Error('AI service not configured');
    }

    try {
      const prompt = `Please provide a concise summary of the following ${request.entityType} information:

${request.content}

Summary should be 2-3 sentences highlighting key points, current status, and any action items.`;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 200,
        temperature: 0.3,
      });

      const summary = response.choices[0]?.message?.content?.trim() || 'Summary not available';

      // Emit event for audit trail
      await this.eventBus.emit(LifecycleEvent.AI_SUMMARIZATION_COMPLETED, {
        tenantId: request.tenantId,
        entityType: request.entityType,
        recordId: request.entityId,
        data: { summary },
        timestamp: new Date(),
      });

      return summary;
    } catch (error) {
      this.logger.error('Failed to summarize document', error);
      throw new Error('Document summarization failed');
    }
  }

  /**
   * Generate smart search recommendations based on user behavior
   */
  async getSearchRecommendations(
    entityType: string,
    tenantId: string,
    userHistory: string[] = [],
  ): Promise<SearchRecommendation> {
    if (!this.openai) {
      return {
        query: '',
        suggestions: [],
        reasoning: 'AI service not configured',
      };
    }

    try {
      const historyContext = userHistory.length > 0
        ? `Recent searches: ${userHistory.join(', ')}`
        : 'No recent search history';

      const prompt = `Based on the following context, suggest 3-5 intelligent search queries for a ${entityType} CRM system:

${historyContext}

Tenant: ${tenantId}

Provide suggestions that would help users find relevant ${entityType} records. Format as a JSON array of search query strings.`;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 150,
        temperature: 0.7,
      });

      const content = response.choices[0]?.message?.content?.trim() || '[]';
      const suggestions = this.parseJsonArray(content);

      return {
        query: userHistory[userHistory.length - 1] || '',
        suggestions,
        reasoning: 'AI-generated recommendations based on usage patterns',
      };
    } catch (error) {
      this.logger.error('Failed to generate search recommendations', error);
      return {
        query: '',
        suggestions: [],
        reasoning: 'Error generating recommendations',
      };
    }
  }

  /**
   * Suggest automated workflows based on entity patterns
   */
  async suggestWorkflows(
    entityType: string,
    tenantId: string,
    sampleData: any[] = [],
  ): Promise<WorkflowSuggestion[]> {
    if (!this.openai) {
      return [];
    }

    try {
      const dataContext = sampleData.length > 0
        ? `Sample ${entityType} data: ${JSON.stringify(sampleData.slice(0, 3))}`
        : 'No sample data available';

      const prompt = `Analyze the following ${entityType} data and suggest 2-3 automated workflow rules that would improve business processes:

${dataContext}

For each suggestion, provide:
1. Trigger condition (when the workflow should run)
2. Conditions to check
3. Actions to perform
4. Confidence level (high/medium/low)

Format as JSON array of workflow objects with trigger, conditions, actions, confidence, and reasoning fields.`;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 300,
        temperature: 0.5,
      });

      const content = response.choices[0]?.message?.content?.trim() || '[]';
      const suggestions = this.parseWorkflowSuggestions(content);

      return suggestions;
    } catch (error) {
      this.logger.error('Failed to generate workflow suggestions', error);
      return [];
    }
  }

  /**
   * Process natural language queries into domain filters
   */
  async processNaturalLanguageQuery(
    query: string,
    entityType: string,
    _tenantId: string,
  ): Promise<any[][]> {
    if (!this.openai) {
      throw new Error('AI service not configured');
    }

    try {
      const prompt = `Convert the following natural language query into a domain filter array for a ${entityType} CRM system:

Query: "${query}"

Domain format: [['field', 'operator', 'value'], ...]
Supported operators: =, !=, >, <, >=, <=, like, ilike, in, not in
Supported fields: name, email, status, created_at, updated_at, and custom fields

Return only the domain array as valid JSON.`;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 100,
        temperature: 0.1,
      });

      const content = response.choices[0]?.message?.content?.trim() || '[]';
      const domain = JSON.parse(content);

      if (!Array.isArray(domain)) {
        throw new Error('Invalid domain format');
      }

      return domain;
    } catch (error) {
      this.logger.error('Failed to process natural language query', error);
      // Fallback to simple text search
      return [['name', 'ilike', `%${query}%`]];
    }
  }

  /**
   * Analyze entity data for insights and recommendations
   */
  async analyzeEntityData(
    entityType: string,
    tenantId: string,
    data: any[],
  ): Promise<{
    insights: string[];
    recommendations: string[];
    trends: string[];
  }> {
    if (!this.openai || data.length === 0) {
      return {
        insights: [],
        recommendations: [],
        trends: [],
      };
    }

    try {
      const dataSummary = JSON.stringify(data.slice(0, 10)); // Limit for token usage

      const prompt = `Analyze the following ${entityType} data and provide:
1. Key insights about the data
2. Business recommendations
3. Notable trends or patterns

Data: ${dataSummary}

Format response as JSON with insights, recommendations, and trends arrays.`;

      const response = await this.openai.chat.completions.create({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 250,
        temperature: 0.4,
      });

      const content = response.choices[0]?.message?.content?.trim() || '{}';
      return JSON.parse(content);
    } catch (error) {
      this.logger.error('Failed to analyze entity data', error);
      return {
        insights: ['Analysis not available'],
        recommendations: [],
        trends: [],
      };
    }
  }

  private parseJsonArray(content: string): string[] {
    try {
      const parsed = JSON.parse(content);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      // Fallback: extract quoted strings
      const matches = content.match(/"([^"]+)"/g);
      return matches ? matches.map(m => m.slice(1, -1)) : [];
    }
  }

  private parseWorkflowSuggestions(content: string): WorkflowSuggestion[] {
    try {
      const parsed = JSON.parse(content);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
}