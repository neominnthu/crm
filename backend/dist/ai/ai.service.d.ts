import { ConfigService } from '@nestjs/config';
import { EventBusService } from '../events/event-bus.service';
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
export declare class AiService {
    private configService;
    private eventBus;
    private orm;
    private readonly logger;
    private openai;
    constructor(configService: ConfigService, eventBus: EventBusService, orm: AdvancedOrmService);
    summarizeDocument(request: SummarizationRequest): Promise<string>;
    getSearchRecommendations(entityType: string, tenantId: string, userHistory?: string[]): Promise<SearchRecommendation>;
    suggestWorkflows(entityType: string, tenantId: string, sampleData?: any[]): Promise<WorkflowSuggestion[]>;
    processNaturalLanguageQuery(query: string, entityType: string, _tenantId: string): Promise<any[][]>;
    analyzeEntityData(entityType: string, tenantId: string, data: any[]): Promise<{
        insights: string[];
        recommendations: string[];
        trends: string[];
    }>;
    private parseJsonArray;
    private parseWorkflowSuggestions;
}
