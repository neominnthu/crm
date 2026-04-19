import { Tenant } from './tenant.entity';
export declare class Workflow {
    id: string;
    tenant: Tenant;
    name: string;
    description?: string;
    entity_type: string;
    trigger_type: string;
    trigger_config?: Record<string, any>;
    conditions?: any[];
    actions?: any[];
    is_active: boolean;
    priority: number;
    error_handling: string;
    max_retries: number;
    created_by?: string;
    created_at: Date;
    updated_at: Date;
}
