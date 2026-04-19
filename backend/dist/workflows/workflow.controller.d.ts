import { WorkflowService } from './workflow.service';
import { Workflow } from '../entities/workflow.entity';
export declare class WorkflowController {
    private readonly workflowService;
    private readonly logger;
    constructor(workflowService: WorkflowService);
    getWorkflows(req: any): Promise<{
        success: boolean;
        data: Workflow[];
        count: number;
    }>;
    getWorkflow(id: string): Promise<{
        success: boolean;
        data: Workflow;
    }>;
    createWorkflow(workflowData: Partial<Workflow>, req: any): Promise<{
        success: boolean;
        data: {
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
        } & Workflow;
        message: string;
    }>;
    updateWorkflow(id: string, updates: Partial<Workflow>): Promise<{
        success: boolean;
        data: Workflow;
        message: string;
    }>;
    triggerWorkflow(id: string, body: {
        entityId?: string;
        entityData?: Record<string, any>;
    }, req: any): Promise<{
        success: boolean;
        data: {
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
        } & import("../entities/workflow-execution.entity").WorkflowExecution;
        message: string;
    }>;
    deleteWorkflow(id: string): Promise<{
        success: boolean;
        message: string;
    }>;
    getExecutionHistory(workflowId: string, limit?: string): Promise<{
        success: boolean;
        data: import("../entities/workflow-execution.entity").WorkflowExecution[];
        count: number;
        workflow_name: string;
    }>;
}
