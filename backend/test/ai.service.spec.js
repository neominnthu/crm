"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const testing_1 = require("@nestjs/testing");
const config_1 = require("@nestjs/config");
const ai_service_1 = require("../src/ai/ai.service");
const event_bus_service_1 = require("../src/events/event-bus.service");
const advanced_orm_service_1 = require("../src/orm/advanced-orm.service");
jest.mock('openai');
describe('Phase 4: AI Integration Service', () => {
    let aiService;
    let configService;
    let eventBus;
    let orm;
    const testTenantId = 'test-tenant-ai';
    const testEntityType = 'lead';
    const mockOpenAI = {
        chat: {
            completions: {
                create: jest.fn(),
            },
        },
    };
    const mockConfigService = {
        get: jest.fn((key) => {
            if (key === 'OPENAI_API_KEY') {
                return 'test-api-key';
            }
            return undefined;
        }),
    };
    const mockEventBus = {
        on: jest.fn(),
        emit: jest.fn().mockResolvedValue(true),
    };
    const mockOrm = {
        search: jest.fn(),
        fetchRecords: jest.fn(),
    };
    beforeEach(async () => {
        jest.resetModules();
        const module = await testing_1.Test.createTestingModule({
            providers: [
                ai_service_1.AiService,
                {
                    provide: config_1.ConfigService,
                    useValue: mockConfigService,
                },
                {
                    provide: event_bus_service_1.EventBusService,
                    useValue: mockEventBus,
                },
                {
                    provide: advanced_orm_service_1.AdvancedOrmService,
                    useValue: mockOrm,
                },
            ],
        }).compile();
        aiService = module.get(ai_service_1.AiService);
        configService = module.get(config_1.ConfigService);
        eventBus = module.get(event_bus_service_1.EventBusService);
        orm = module.get(advanced_orm_service_1.AdvancedOrmService);
    });
    afterEach(() => {
        jest.clearAllMocks();
    });
    describe('Document Summarization', () => {
        it('should summarize contact document successfully', async () => {
            const mockSummary = 'John Doe is an IT Director at TechCorp with $2M annual revenue. Last contacted on April 10, 2026. Follow-up needed for Q2 budget approval.';
            mockOpenAI.chat.completions.create.mockResolvedValueOnce({
                choices: [
                    {
                        message: {
                            content: mockSummary,
                        },
                    },
                ],
            });
            const result = await aiService.summarizeDocument({
                content: 'John Doe is an IT Director at TechCorp...',
                entityType: testEntityType,
                entityId: 'lead123',
                tenantId: testTenantId,
            });
            expect(result).toBe(mockSummary);
            expect(mockEventBus.emit).toHaveBeenCalledWith(event_bus_service_1.LifecycleEvent.AI_SUMMARIZATION_COMPLETED, expect.objectContaining({
                entityType: testEntityType,
                data: expect.objectContaining({
                    summary: mockSummary,
                }),
            }));
        });
        it('should handle summarization API errors gracefully', async () => {
            mockOpenAI.chat.completions.create.mockRejectedValueOnce(new Error('API rate limit exceeded'));
            await expect(aiService.summarizeDocument({
                content: 'Test content',
                entityType: testEntityType,
                entityId: 'lead123',
                tenantId: testTenantId,
            })).rejects.toThrow('Document summarization failed');
        });
    });
    describe('Search Recommendations', () => {
        it('should generate search recommendations based on history', async () => {
            const mockSuggestions = [
                'Find leads in technology sector',
                'High-value accounts with conversion potential',
                'Leads contacted this month',
                'Active opportunities in pipeline',
            ];
            mockOpenAI.chat.completions.create.mockResolvedValueOnce({
                choices: [
                    {
                        message: {
                            content: JSON.stringify(mockSuggestions),
                        },
                    },
                ],
            });
            const result = await aiService.getSearchRecommendations(testEntityType, testTenantId, ['technology leads', 'high value']);
            expect(result.suggestions).toHaveLength(4);
            expect(result.suggestions).toContain('Find leads in technology sector');
            expect(result.reasoning).toContain('AI-generated');
        });
        it('should provide empty recommendations without API key', async () => {
            mockConfigService.get.mockReturnValueOnce(null);
            const serviceWithoutKey = new ai_service_1.AiService(mockConfigService, mockEventBus, mockOrm);
            const result = await serviceWithoutKey.getSearchRecommendations(testEntityType, testTenantId);
            expect(result.suggestions).toEqual([]);
            expect(result.reasoning).toContain('not configured');
        });
    });
    describe('Workflow Suggestions', () => {
        it('should suggest workflows based on entity data patterns', async () => {
            const mockSuggestions = [
                {
                    trigger: 'status_changed',
                    conditions: [['status', '=', 'qualified']],
                    actions: ['send_email', 'create_task'],
                    confidence: 0.9,
                    reasoning: 'Leads marked qualified typically need follow-up',
                },
                {
                    trigger: 'created',
                    conditions: [['source', '=', 'web_form']],
                    actions: ['assign_to_sales'],
                    confidence: 0.85,
                    reasoning: 'Web form submissions should route to sales team',
                },
            ];
            mockOpenAI.chat.completions.create.mockResolvedValueOnce({
                choices: [
                    {
                        message: {
                            content: JSON.stringify(mockSuggestions),
                        },
                    },
                ],
            });
            const sampleData = [
                { id: '1', status: 'qualified', source: 'web_form' },
                { id: '2', status: 'contacted', source: 'email' },
            ];
            const result = await aiService.suggestWorkflows(testEntityType, testTenantId, sampleData);
            expect(result).toHaveLength(2);
            expect(result[0].trigger).toBe('status_changed');
            expect(result[0].confidence).toBe(0.9);
        });
        it('should return empty array if no sample data provided', async () => {
            const result = await aiService.suggestWorkflows(testEntityType, testTenantId, []);
            expect(result).toEqual([]);
        });
    });
    describe('Natural Language Query Processing', () => {
        it('should convert natural language to domain filters', async () => {
            const mockDomain = [
                ['status', '=', 'active'],
                ['value', '>', 100000],
            ];
            mockOpenAI.chat.completions.create.mockResolvedValueOnce({
                choices: [
                    {
                        message: {
                            content: JSON.stringify(mockDomain),
                        },
                    },
                ],
            });
            const result = await aiService.processNaturalLanguageQuery('Show me active leads with value over 100k', testEntityType, testTenantId);
            expect(result).toEqual(mockDomain);
            expect(result[0][0]).toBe('status');
            expect(result[1][2]).toBe(100000);
        });
        it('should fallback to simple text search on parsing error', async () => {
            mockOpenAI.chat.completions.create.mockResolvedValueOnce({
                choices: [
                    {
                        message: {
                            content: 'Invalid JSON response',
                        },
                    },
                ],
            });
            const result = await aiService.processNaturalLanguageQuery('Find tech companies', testEntityType, testTenantId);
            expect(result).toEqual([['name', 'ilike', '%Find tech companies%']]);
        });
        it('should handle API errors gracefully with fallback', async () => {
            mockOpenAI.chat.completions.create.mockRejectedValueOnce(new Error('API error'));
            const result = await aiService.processNaturalLanguageQuery('Find leads', testEntityType, testTenantId);
            expect(Array.isArray(result)).toBe(true);
            expect(result[0][1]).toBe('ilike');
        });
    });
    describe('Entity Data Analysis', () => {
        it('should analyze entity data and provide insights', async () => {
            const mockAnalysis = {
                insights: [
                    '75% of leads are from tech sector',
                    'Average deal value is $250,000',
                    'Sales cycle averages 45 days',
                ],
                recommendations: [
                    'Focus on high-value tech leads',
                    'Improve qualification process to reduce cycle time',
                    'Build specialized tech sales team',
                ],
                trends: [
                    'Increasing interest from financial sector',
                    'Growing demand for integration services',
                ],
            };
            mockOpenAI.chat.completions.create.mockResolvedValueOnce({
                choices: [
                    {
                        message: {
                            content: JSON.stringify(mockAnalysis),
                        },
                    },
                ],
            });
            const sampleData = [
                { id: '1', industry: 'Technology', value: 300000 },
                { id: '2', industry: 'Technology', value: 250000 },
                { id: '3', industry: 'Finance', value: 200000 },
            ];
            const result = await aiService.analyzeEntityData(testEntityType, testTenantId, sampleData);
            expect(result.insights).toHaveLength(3);
            expect(result.recommendations).toHaveLength(3);
            expect(result.trends).toHaveLength(2);
        });
        it('should return empty analysis for empty data', async () => {
            const result = await aiService.analyzeEntityData(testEntityType, testTenantId, []);
            expect(result.insights).toEqual([]);
            expect(result.recommendations).toEqual([]);
            expect(result.trends).toEqual([]);
        });
        it('should handle analysis errors gracefully', async () => {
            mockOpenAI.chat.completions.create.mockRejectedValueOnce(new Error('Analysis failed'));
            const sampleData = [{ id: '1', value: 100000 }];
            const result = await aiService.analyzeEntityData(testEntityType, testTenantId, sampleData);
            expect(result.insights).toContain('Analysis not available');
            expect(result.recommendations).toEqual([]);
        });
    });
});
//# sourceMappingURL=ai.service.spec.js.map