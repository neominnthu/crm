import { Tenant } from './tenant.entity';
import { User } from './user.entity';
export declare class DynamicEntity {
    id: string;
    tenant_id: string;
    tenant: Tenant;
    created_by_id?: string;
    created_by?: User;
    entity_type: string;
    name?: string;
    email?: string;
    status?: string;
    score?: number;
    custom_fields: Record<string, any>;
    created_at: Date;
    updated_at: Date;
    deleted_at?: Date;
}
export interface CustomFieldSchema {
    [fieldName: string]: {
        type: 'string' | 'number' | 'boolean' | 'date' | 'json';
        required?: boolean;
        default?: any;
    };
}
