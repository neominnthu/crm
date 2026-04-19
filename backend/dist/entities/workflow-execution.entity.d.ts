import { Tenant } from './tenant.entity';
import { Workflow } from './workflow.entity';
export declare class WorkflowExecution {
    id: string;
    tenant: Tenant;
    workflow: Workflow;
    entity_id: string;
    triggered_at: Date;
    started_at?: Date;
    completed_at?: Date;
    status: string;
    error_message?: string;
    execution_log?: any[];
}
