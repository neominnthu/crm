import { AiService, SummarizationRequest, SearchRecommendation, WorkflowSuggestion } from './ai.service';
export declare class AiController {
    private readonly aiService;
    constructor(aiService: AiService);
    summarizeDocument(request: SummarizationRequest): Promise<{
        summary: string;
    }>;
    getSearchRecommendations(body: {
        entityType: string;
        tenantId: string;
        userHistory?: string[];
    }): Promise<SearchRecommendation>;
    suggestWorkflows(body: {
        entityType: string;
        tenantId: string;
        sampleData?: any[];
    }): Promise<WorkflowSuggestion[]>;
    processNaturalLanguageQuery(body: {
        query: string;
        entityType: string;
        tenantId: string;
    }): Promise<{
        domain: any[][];
    }>;
    analyzeEntityData(body: {
        entityType: string;
        tenantId: string;
        data: any[];
    }): Promise<{
        insights: string[];
        recommendations: string[];
        trends: string[];
    }>;
}
