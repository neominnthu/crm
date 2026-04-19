import { OnModuleInit } from '@nestjs/common';
import { Repository } from 'typeorm';
import { EventBusService } from '../events/event-bus.service';
import { DynamicEntityService } from '../services/dynamic-entity.service';
import { Workflow } from '../entities/workflow.entity';
import { WorkflowExecution } from '../entities/workflow-execution.entity';
export declare class WorkflowService implements OnModuleInit {
    private readonly eventBus;
    private readonly dynamicEntityService;
    private readonly workflowRepo;
    private readonly executionRepo;
    private readonly logger;
    private readonly executionQueue;
    private isProcessing;
    private readonly MAX_EXECUTION_DEPTH;
    private readonly MAX_QUEUE_SIZE;
    constructor(eventBus: EventBusService, dynamicEntityService: DynamicEntityService, workflowRepo: Repository<Workflow>, executionRepo: Repository<WorkflowExecution>);
    onModuleInit(): void;
    private handleEntityEvent;
    private processExecutionQueue;
    triggerWorkflow(workflowId: string, payload: {
        tenantId: string;
        entityId?: string;
        entityData?: Record<string, any>;
        userId?: string;
    }): Promise<{
        tenant: {
            id: string;
        };
        workflow: {
            id: string;
        };
        entity_id: string;
        triggered_at: Date;
        status: string;
        execution_log: any[];
    } & WorkflowExecution>;
    private executeWorkflow;
    private performExecution;
    private executeWorkflowActions;
    private saveExecutionToDb;
    private executeAction;
    private actionCreateRecord;
    private actionUpdateRecord;
    private actionSendEmail;
    private validateWebhookUrl;
    private actionCallWebhook;
    private actionLogActivity;
    private evaluateConditions;
    private evaluateDomain;
    private templateSubstitute;
    private generateId;
    createWorkflow(tenantId: string, workflow: Partial<Workflow>): Promise<{
        tenant: {
            id: string;
        };
        created_at: Date;
        id?: string;
        name?: string;
        description?: string;
        entity_type?: string;
        trigger_type?: string;
        trigger_config?: Record<string, any>;
        conditions?: any[];
        actions?: any[];
        is_active?: boolean;
        priority?: number;
        error_handling?: string;
        max_retries?: number;
        created_by?: string;
        updated_at?: Date;
    } & Workflow>;
    getWorkflows(tenantId: string): Promise<Workflow[]>;
    getWorkflow(id: string): Promise<Workflow>;
    updateWorkflow(id: string, updates: Partial<Workflow>): Promise<Workflow>;
    deleteWorkflow(id: string): Promise<void>;
    getExecutionHistory(workflowId: string, limit?: number): Promise<WorkflowExecution[]>;
}
