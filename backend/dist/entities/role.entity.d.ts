import { Tenant } from './tenant.entity';
import { RolePermission } from './role-permission.entity';
import { UserRole } from './user-role.entity';
export declare class Role {
    id: string;
    tenant: Tenant;
    name: string;
    description?: string;
    is_system: boolean;
    created_at: Date;
    updated_at: Date;
    rolePermissions: RolePermission[];
    userRoles: UserRole[];
}
