import { Tenant } from './tenant.entity';
import { User } from './user.entity';
export declare class AuditLog {
    id: string;
    tenant: Tenant;
    user: User;
    entity_type: string;
    entity_id?: string;
    action: string;
    before_values?: Record<string, any>;
    after_values?: Record<string, any>;
    changed_fields?: string[];
    comment?: string;
    ip_address?: string;
    user_agent?: string;
    created_at: Date;
}
