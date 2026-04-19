import { Tenant } from './tenant.entity';
import { RolePermission } from './role-permission.entity';
export declare class Permission {
    id: string;
    tenant: Tenant;
    resource: string;
    action: string;
    description?: string;
    condition?: Record<string, any>;
    created_at: Date;
    rolePermissions: RolePermission[];
}
