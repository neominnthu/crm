"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const openai_1 = require("openai");
const event_bus_service_1 = require("../events/event-bus.service");
const advanced_orm_service_1 = require("../orm/advanced-orm.service");
let AiService = class AiService {
    constructor(configService, eventBus, orm) {
        this.configService = configService;
        this.eventBus = eventBus;
        this.orm = orm;
        this.logger = new common_1.Logger('AiService');
        const apiKey = this.configService.get('OPENAI_API_KEY');
        if (apiKey) {
            this.openai = new openai_1.default({ apiKey });
        }
        else {
            this.logger.warn('OpenAI API key not configured. AI features will be disabled.');
        }
    }
    async summarizeDocument(request) {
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
            await this.eventBus.emit(event_bus_service_1.LifecycleEvent.AI_SUMMARIZATION_COMPLETED, {
                tenantId: request.tenantId,
                entityType: request.entityType,
                recordId: request.entityId,
                data: { summary },
                timestamp: new Date(),
            });
            return summary;
        }
        catch (error) {
            this.logger.error('Failed to summarize document', error);
            throw new Error('Document summarization failed');
        }
    }
    async getSearchRecommendations(entityType, tenantId, userHistory = []) {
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
        }
        catch (error) {
            this.logger.error('Failed to generate search recommendations', error);
            return {
                query: '',
                suggestions: [],
                reasoning: 'Error generating recommendations',
            };
        }
    }
    async suggestWorkflows(entityType, tenantId, sampleData = []) {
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
        }
        catch (error) {
            this.logger.error('Failed to generate workflow suggestions', error);
            return [];
        }
    }
    async processNaturalLanguageQuery(query, entityType, _tenantId) {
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
        }
        catch (error) {
            this.logger.error('Failed to process natural language query', error);
            return [['name', 'ilike', `%${query}%`]];
        }
    }
    async analyzeEntityData(entityType, tenantId, data) {
        if (!this.openai || data.length === 0) {
            return {
                insights: [],
                recommendations: [],
                trends: [],
            };
        }
        try {
            const dataSummary = JSON.stringify(data.slice(0, 10));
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
        }
        catch (error) {
            this.logger.error('Failed to analyze entity data', error);
            return {
                insights: ['Analysis not available'],
                recommendations: [],
                trends: [],
            };
        }
    }
    parseJsonArray(content) {
        try {
            const parsed = JSON.parse(content);
            return Array.isArray(parsed) ? parsed : [];
        }
        catch {
            const matches = content.match(/"([^"]+)"/g);
            return matches ? matches.map(m => m.slice(1, -1)) : [];
        }
    }
    parseWorkflowSuggestions(content) {
        try {
            const parsed = JSON.parse(content);
            return Array.isArray(parsed) ? parsed : [];
        }
        catch {
            return [];
        }
    }
};
exports.AiService = AiService;
exports.AiService = AiService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService,
        event_bus_service_1.EventBusService,
        advanced_orm_service_1.AdvancedOrmService])
], AiService);
//# sourceMappingURL=ai.service.js.map